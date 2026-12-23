"""Verify slide order, editable PowerPoint content, Morph pairs and timing targets."""
import argparse
from collections import Counter
from copy import deepcopy
from io import BytesIO
from pathlib import Path, PurePosixPath
from posixpath import join, normpath
from zipfile import ZipFile

from lxml import etree
from PIL import Image

from motion import MC, P, P14, P159, q

A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"p": P, "a": A, "mc": MC, "p14": P14, "p159": P159, "r": R}
SCOPE = {
    2: ["Вымышленный сценарий"],
    3: ["Воркшоп по дизайну", "Клуб настольных игр", "Команда приложения"],
    4: ["Первокурсники", "Студенты с проектами", "Студсовет и организаторы"],
    5: ["Сильные стороны", "Слабые стороны", "Возможности", "Угрозы"],
    6: ["B2B", "БЕСПЛАТНО", "Лицензия для кампуса", "модерация"],
    7: ["Мероприятия", "Идеи", "Проекты"],
    8: ["Пять целей пилота", "4 недели", "100 зарегистрированных студентов",
        "≥ 50%", "≤ 60 сек", "≥ 30", "≥ 10"],
    9: ["20 студентов", "4 недели", "4 из 5", "критических ошибок"],
    10: ["1–2 нед.", "3–5 нед.", "6–9 нед.", "10 нед.", "100 студентами"],
    11: ["Асан Шабатыров", "Артём Манукян", "Артём Куликов", "Насрулла Магомедов",
         "Frontend, интерфейс", "Дизайн-менеджмент", "Тимлид, спикер", "Тестирование",
         "Figma, GitHub, сервер и база данных", "100 студентов и 4 недели пилота"],
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def verify(path, xsd):
    schema = etree.XMLSchema(file=str(xsd)) if xsd else None
    with ZipFile(path) as archive:
        check(archive.testzip() is None, "Damaged ZIP member")
        names = set(archive.namelist())
        pres = etree.fromstring(archive.read("ppt/presentation.xml"))
        order = pres.findall("./p:sldIdLst/p:sldId", NS)
        geometry = pres.find("./p:sldSz", NS)
        check(len(order)==11, "Expected 11 slides")
        check(int(geometry.get("cx"))*9==int(geometry.get("cy"))*16, "Expected 16:9")
        if pres.find("p:embeddedFontLst", NS) is not None:
            check(pres.get("saveSubsetFonts","0")=="0", "Only a subset of the font was embedded")
        if schema:
            schema.assertValid(pres)
        pres_rels = etree.fromstring(archive.read("ppt/_rels/presentation.xml.rels"))
        targets = {item.get("Id"): item.get("Target") for item in pres_rels}
        media, effect_kinds, previous, forced_pairs, durations = set(), Counter(), {}, {}, []
        total_text = total_objects = 0

        for index, slide_id in enumerate(order, 1):
            part = normpath(join("ppt", targets[slide_id.get(q(R,"id"))]))
            xml = etree.fromstring(archive.read(part))
            check(xml.get("show")!="0", f"Slide {index} is hidden")
            ids = xml.xpath("//p:cNvPr/@id", namespaces=NS)
            check(len(ids)==len(set(ids)), f"Slide {index} has duplicate shape IDs")
            total_objects += len(ids)-1
            shape_text = xml.xpath("//p:sp//a:t/text()", namespaces=NS)
            check(len(shape_text)>6, f"Slide {index} has too little editable text")
            total_text += len(shape_text)
            words = " ".join(shape_text)
            for item in SCOPE.get((1,11,2,3,4,5,6,7,8,9,10)[index-1], []):
                check(item in words, f"Slide {index} is missing {item!r}")
            if index==9:
                check(shape_text.count("≥ 10")==2, "Slide 8 must show both ≥10 goals")

            pictures = xml.xpath("//p:pic//a:blip", namespaces=NS)
            slide_name = PurePosixPath(part)
            rel_path = f"{str(slide_name.parent)}/_rels/{slide_name.name}.rels"
            rels = etree.fromstring(archive.read(rel_path))
            slide_targets = {item.get("Id"): item for item in rels}
            for pic in pictures:
                ref = slide_targets[pic.get(q(R,"embed"))]
                target = normpath(join(str(slide_name.parent), ref.get("Target")))
                check(ref.get("TargetMode")!="External" and target in names, "Image is not embedded")
                media.add(target)

            duplicates = Counter(xml.xpath('//p:cNvPr[starts-with(@name,"!!")]/@name', namespaces=NS))
            check(all(count == 1 for count in duplicates.values()), f"Slide {index} has duplicate Morph names")
            current = {}
            for shape in xml.xpath("//p:cNvPr[starts-with(@name,'!!')]", namespaces=NS):
                obj = shape.getparent().getparent()
                xform = obj.find("p:spPr/a:xfrm", NS)
                current[shape.get("name")] = (etree.QName(obj).localname,
                                               etree.tostring(xform, with_tail=False) if xform is not None else b"")
            if index>1:
                matches = current.keys() & previous.keys()
                check(len(matches)>=5, f"Slide {index} is missing matching Morph objects")
                check(all(current[key][0]==previous[key][0] for key in matches), "Inconsistent Morph types")
                check(sum(current[key]!=previous[key] for key in matches)>=3, "Morph pairs lack motion")
                forced_pairs[index] = len(matches)
            previous = current

            altern = xml.find("./mc:AlternateContent", NS)
            preferred = altern.find("./mc:Choice/p:transition", NS)
            fallback = altern.find("./mc:Fallback/p:transition", NS)
            check(preferred.get("advClick")=="1" and preferred.get("advTm") is None,
                  f"Slide {index} advances automatically")
            check(fallback.find("p:fade",NS) is not None, f"Slide {index} lacks fallback Fade")
            duration = int(preferred.get(q(P14,"dur")))
            durations.append(duration)
            check(700<=duration<=1500,f"Slide {index} transition is outside requested range")
            morph = preferred.find("p159:morph", NS)
            check((morph is None) if index==1 else (morph is not None and morph.get("option")=="byObject"),
                  f"Slide {index} does not contain expected Morph XML")
            timing_ids = xml.xpath("./p:timing//p:cTn/@id", namespaces=NS)
            check(bool(timing_ids) and len(timing_ids)==len(set(timing_ids)), f"Slide {index} timing ids")
            time_targets = set(xml.xpath("./p:timing//p:spTgt/@spid", namespaces=NS))
            check(bool(time_targets) and time_targets<=set(ids), f"Invalid animation target on slide {index}")
            nodes = xml.xpath("./p:timing//p:cTn[@presetClass]", namespaces=NS)
            for node in nodes:
                check(node.get("nodeType") in {"withEffect","afterEffect"}, "Requires click to build")
                effect_kinds[node.get("presetID")] += 1
            if schema:
                xml.replace(altern,deepcopy(fallback))
                schema.assertValid(xml)

        for member in sorted(media):
            with Image.open(BytesIO(archive.read(member))) as image:
                image.verify()
        embed = pres.xpath("./p:embeddedFontLst/p:embeddedFont/p:font/@typeface", namespaces=NS)
        for rid in pres.xpath("./p:embeddedFontLst//@r:id", namespaces=NS):
            raw = archive.read(normpath(join("ppt",targets[rid])))
            check(int.from_bytes(raw[:4],"little")==len(raw) and raw[34:36]==b"LP", "Invalid embedded font")
        check(len(set(durations))>5, "Transition durations are insufficiently varied")
        print(f"11 slides | 16:9 | {total_objects} editable objects | {total_text} editable text runs")
        print(f"10 Morph + 1 Fade | durations in ms: {durations}")
        print(f"Morph pairs by target slide: {forced_pairs}")
        print(f"{sum(effect_kinds.values())} native builds (preset counts: {dict(effect_kinds)})")
        print(f"{len(media)} verified embedded image parts | font families: {embed}")
        print("ECMA-376 Transitional schema verified for presentation and compatibility slide markup." if xsd
              else "Package, transition metadata, and animation target checks passed.")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("presentation", type=Path)
    cli.add_argument("--xsd", type=Path, help="path to pml.xsd from ECMA-376 Part 4")
    args = cli.parse_args()
    verify(args.presentation,args.xsd)

"""Attach complete editable EOT fonts, or use the compatible typography in build.py."""
from struct import unpack_from
from xml.etree import ElementTree
from zipfile import ZipFile

from pptx.opc.constants import RELATIONSHIP_TYPE
from pptx.opc.package import Part
from pptx.opc.packuri import PackURI
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement

FACES = {
    "Unbounded": {"bold": "Unbounded-700"},
    "Manrope": {"regular": "Manrope-400", "bold": "Manrope-700"},
}
FONT_CONTENT_TYPE = "application/x-fontdata"


def read_fonts(location):
    if location.is_dir():
        return {key: (location / f"{key}.eot").read_bytes()
                for roles in FACES.values() for key in roles.values()}
    # A previous copy of the deck can supply identical font parts for a rebuild.
    rel_ns = "{http://schemas.openxmlformats.org/package/2006/relationships}"
    with ZipFile(location) as package:
        presentation = ElementTree.fromstring(package.read("ppt/presentation.xml"))
        rels = ElementTree.fromstring(package.read("ppt/_rels/presentation.xml.rels"))
        targets = {part.get("Id"): part.get("Target") for part in rels.findall(rel_ns + "Relationship")}
        result = {}
        for family in presentation.findall(".//"+qn("p:embeddedFont")):
            name = family.find(qn("p:font")).get("typeface")
            for role, key in FACES.get(name, {}).items():
                rid = family.find(qn(f"p:{role}")).get(qn("r:id"))
                result[key] = package.read("ppt/" + targets[rid])
        return result


def embed_fonts(deck, files):
    root = deck.part._element
    root.set("embedTrueTypeFonts", "1")
    root.set("saveSubsetFonts", "0")
    font_list = OxmlElement("p:embeddedFontLst")
    root.insert_element_before(font_list, "p:custShowLst", "p:photoAlbum", "p:custDataLst",
                               "p:kinsoku", "p:defaultTextStyle", "p:extLst")
    for family, roles in FACES.items():
        font_record = OxmlElement("p:embeddedFont")
        font_list.append(font_record)
        font = OxmlElement("p:font")
        font.set("typeface", family)
        font.set("charset", "0")
        font.set("pitchFamily", "34")
        reference = files[next(iter(roles.values()))]
        font.set("panose", reference[16:26].hex().upper())
        font_record.append(font)
        for role, key in roles.items():
            raw = files[key]
            if len(raw)<82 or unpack_from("<I",raw)[0]!=len(raw) or raw[34:36]!=b"LP":
                raise ValueError(f"{key}: invalid EOT header")
            part = Part(PackURI(f"/ppt/fonts/{key}.fntdata"), FONT_CONTENT_TYPE,
                        deck.part.package, raw)
            resource = OxmlElement(f"p:{role}")
            resource.set(qn("r:id"), deck.part.relate_to(part, RELATIONSHIP_TYPE.FONT))
            font_record.append(resource)

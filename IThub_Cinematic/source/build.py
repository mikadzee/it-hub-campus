"""Generate the editable 16:9 IThubSocialnet PowerPoint from the included assets."""
import argparse
from pathlib import Path
from lxml import etree

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt

from motion import Timeline, transition
from fonts import embed_fonts, read_fonts

ASSETS = Path(__file__).resolve().parent / "assets"
W, H = 1600, 900
BG, NAVY, BLUE, CYAN = "03050C", "071735", "2563FF", "38BDF8"
WHITE, MUTED, ICE = "F5F7FF", "9BAAC5", "8DDDFF"
EDGE, PANEL = "2B4778", "0A1833"
DISPLAY, BODY = "Display", "Body"
FONT_FAMILIES = {DISPLAY: "Arial", BODY: "Arial"}
PAGE_DURATIONS = [790, 1420, 1110, 1480, 1230, 980, 1210, 1390, 1480, 1240, 1310]
PHOTO_SOURCES = {
    "students": "Charlotte May, Positive multiethnic students working together, Pexels — https://www.pexels.com/photo/positive-multiethnic-students-working-together-5965540/",
    "project-team": "Andy Barbour, Group of Students Working Together, Pexels — https://www.pexels.com/photo/group-of-students-working-together-6684552/",
    "campus-event": "Yusuf Çelik, Diverse University Lecture Hall Audience, Pexels — https://www.pexels.com/photo/diverse-university-lecture-hall-audience-31367498/",
    "coding": "Christina Morillo, Pexels — https://www.pexels.com/photo/close-up-photo-of-person-typing-on-laptop-1181675/",
    "lab": "Polina Zimmerman, Photo Of Computers Near Window, Pexels — https://www.pexels.com/photo/photo-of-computers-near-window-3747486/",
    "silk": "Allec Gomes, Smooth Dark Blue Pattern, Pexels — https://www.pexels.com/photo/smooth-dark-blue-pattern-12306417/",
}


def u(value):
    return int(round(Inches(value / 120)))


def rgb(color):
    return RGBColor.from_string(color)


def solid_alpha(element, opacity):
    color = element.find(".//" + qn("a:srgbClr"))
    if color is not None and opacity != 100:
        alpha = OxmlElement("a:alpha")
        alpha.set("val", str(round(opacity * 1000)))
        color.append(alpha)


def paint(shape, fill, stroke, weight=1, opacity=100):
    if fill:
        shape.fill.solid()
        shape.fill.fore_color.rgb = rgb(fill)
        solid_alpha(shape._element.spPr.find(qn("a:solidFill")), opacity)
    else:
        shape.fill.background()
    if stroke:
        shape.line.color.rgb = rgb(stroke)
        shape.line.width = Pt(weight)
    else:
        shape.line.fill.background()
    return shape


def glow(shape, hue=CYAN, opacity=28, radius=16):
    sp_pr = shape._element.spPr
    effects = sp_pr.find(qn("a:effectLst"))
    if effects is None:
        effects = OxmlElement("a:effectLst")
        sp_pr.append(effects)
    halo = OxmlElement("a:glow")
    halo.set("rad", str(round(radius * 12700)))
    color = OxmlElement("a:srgbClr")
    color.set("val", hue)
    halo.append(color)
    solid_alpha(halo, opacity)
    effects.insert(0, halo)


class Scene:
    def __init__(self, deck, number, section, sources=(), notes=""):
        self.number = len(deck.slides) + 1
        self.theme_index = number
        self.slide = deck.slides.add_slide(deck.slide_layouts[6])
        self.slide.background.fill.solid()
        self.slide.background.fill.fore_color.rgb = rgb(BG)
        self.shapes = self.slide.shapes
        self.build = Timeline()
        self.section = section
        self.sources = sources
        self.notes = notes

    def shape(self, name, x, y, w, h, fill=None, stroke=None, weight=1, opacity=100,
              kind=MSO_SHAPE.RECTANGLE, rotation=0):
        obj = self.shapes.add_shape(kind, u(x), u(y), u(w), u(h))
        obj.name = name
        obj.rotation = rotation % 360
        return paint(obj, fill, stroke, weight, opacity)

    def cut(self, name, x, y, w, h, fill=PANEL, stroke=EDGE, cut=23, opacity=100):
        return self.poly(name, [(x, y), (x+w-cut, y), (x+w, y+cut), (x+w, y+h),
                                (x+cut, y+h), (x, y+h-cut)], fill, stroke, opacity=opacity)

    def round(self, name, x, y, w, h, fill=PANEL, stroke=EDGE, radius=.14, opacity=100):
        box = self.shape(name, x, y, w, h, fill, stroke, .85, opacity, MSO_SHAPE.ROUNDED_RECTANGLE)
        box.adjustments[0] = radius
        return box

    def poly(self, name, pts, fill, stroke=None, weight=1, opacity=100):
        a, b = pts[0]
        obj = self.shapes.build_freeform(u(a), u(b)).add_line_segments(
            [(u(x), u(y)) for x, y in pts[1:]], close=True).convert_to_shape()
        obj.name = name
        return paint(obj, fill, stroke, weight, opacity)

    def line(self, name, x, y, x2, y2, color=EDGE, width=1):
        obj = self.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, u(x), u(y), u(x2), u(y2))
        obj.name = name
        obj.line.color.rgb = rgb(color)
        obj.line.width = Pt(width)
        return obj

    def text(self, name, text, x, y, width, height, size=17, color=WHITE,
             font=BODY, bold=False, align=PP_ALIGN.LEFT, tracking=0, spacing=1.09,
             rotation=0, anchor=MSO_ANCHOR.TOP):
        return self.text_into(
            self.shapes.add_textbox(u(x), u(y), u(width), u(height)), name, text, size, color,
            font, bold, align, tracking, spacing, rotation, anchor
        )

    def text_into(self, obj, name, text, size, color, font, bold, align, tracking, spacing, rotation, anchor):
        obj.name = name
        obj.rotation = rotation % 360
        frame = obj.text_frame
        frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
        frame.word_wrap = False  # Explicit line breaks are stable across the two supported families.
        frame.auto_size = MSO_AUTO_SIZE.NONE
        frame.vertical_anchor = anchor
        frame.clear()
        for index, value in enumerate(text.split("\n")):
            p = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
            p.alignment = align
            p.space_after = p.space_before = Pt(0)
            p.line_spacing = Pt(size * spacing)
            run = p.add_run()
            run.text = value
            run.font.name = FONT_FAMILIES[font]
            run.font.size = Pt(size)
            run.font.bold = bold or font == DISPLAY
            run.font.color.rgb = rgb(color)
            style = run._r.get_or_add_rPr()
            style.set("lang", "ru-RU")
            style.set("spc", str(int(tracking*100)))
        return obj

    def caption(self, text, x, y, w=500, color=ICE, name="Метка"):
        return self.text(name, text, x, y, w, 24, 10.5, color, bold=True, tracking=1.35)

    def image(self, name, asset, x, y, w, h=None, center=(.5, .5)):
        path = ASSETS / asset
        with Image.open(path) as im:
            iw, ih = im.size
        h = h if h is not None else w * ih / iw
        obj = self.shapes.add_picture(str(path), u(x), u(y), u(w), u(h))
        obj.name = name
        want, actual = w / h, iw / ih
        if want < actual:
            space = 1 - want/actual
            obj.crop_left, obj.crop_right = space*center[0], space*(1-center[0])
        else:
            space = 1 - actual/want
            obj.crop_top, obj.crop_bottom = space*center[1], space*(1-center[1])
        return obj

    def group(self, name, *objects, rotation=0):
        group = self.shapes.add_group_shape(objects)
        group.name = name
        group.rotation = rotation % 360
        return group

    def badge(self, text, x, y, color=ICE, fill="112954", width=49):
        shape = self.round(f"Маркер {text}", x, y, width, 42, fill, "2A5186", .22)
        return self.text_into(shape, shape.name, text, 12, color, BODY, True, PP_ALIGN.CENTER,
                              .25, 1, 0, MSO_ANCHOR.MIDDLE)

    def background(self, mood="mid", texture=False):
        n = self.theme_index - 1
        if texture:
            self.image("Фоновая фотография / синий шёлк", "textures/silk-blue.jpg",
                       -57, -42, 1714, 984, (.43, .52))
            self.shape("Тонировка фоновой фотографии", 0, 0, W, H, BG, opacity=72)
        self.image("!!back_light", "textures/blue-light.png",
                   350 + (n*66) % 310, -140+(n*41)%147, 1240, 1060)
        if mood == "low":
            self.shape("Смягчение заднего плана", 0, 0, W, H, BG, opacity=30)
        x = [1050, 1190, 1305, 1160, 1240, 1310, 1150, 1270, 1160, 1370, 1100][n]
        y = [285, 417, 359, 285, 530, 312, 420, 660, 489, 503, 535][n]
        self.shape("!!back_aperture", x-281, y-281, 562, 562, None, "122B58", 1.15,
                   kind=MSO_SHAPE.DIAMOND, rotation=[0, 7, 0, 0, 10, 0, -6, 0, 9, -8, 0][n])
        self.shape("!!back_aperture_inner", x-244, y-244, 488, 488, None, "0D2043", 1,
                   kind=MSO_SHAPE.DIAMOND, rotation=[0, 7, 0, 0, 10, 0, -6, 0, 9, -8, 0][n])
        shift = [735, 1050, 835, 1015, 1035, 1040, 904, 832, 1100, 1305, 980][n]
        self.poly("!!front_plane", [(shift,900),(shift+210,690),(shift+234,690),
                                    (shift+24,900)], "112D63", opacity=68)
        self.poly("!!front_edge", [(shift+19,900),(shift+229,690),(shift+231,690),
                                   (shift+21,900)], "2867B9", opacity=58)

    def header(self, title, subtitle=None, size=45):
        self.caption(self.section, 88, 59, name="Раздел")
        self.text("Title", title, 86, 101, 1430, 130 if "\n" in title else 101,
                  size, font=DISPLAY, tracking=-1.05, spacing=.99)
        if subtitle:
            self.text("Subtitle", subtitle, 89, 205, 1420, 71, 19, MUTED)

    def footer(self):
        self.line("Нижняя линия", 87, 825, 1513, 825, "263D67", .8)
        self.image("!!brand_logo", "logos/socialnet-blue.png", 88, 846, 25, 25)
        self.text("Подпись бренда", "IThubSocialnet", 125, 849, 270, 25, 10, MUTED, bold=True)
        self.text("Номер слайда", f"{self.number:02d} / 11", 1372, 847, 141, 27,
                  10.5, MUTED, align=PP_ALIGN.RIGHT, tracking=1.2)

    def anchor_device(self, x, y, w, rotation=0):
        obj = self.image("!!hero_device", "illustrations/laptop.png", x, y, w)
        obj.rotation = rotation % 360
        props = obj._element.find("./" + qn("p:nvPicPr") + "/" + qn("p:cNvPr"))
        extensions = etree.SubElement(props, qn("a:extLst"))
        ext = etree.SubElement(extensions, qn("a:ext"), uri="{FF2B5EF4-FFF2-40B4-BE49-F238E27FC236}")
        ns = "http://schemas.microsoft.com/office/drawing/2014/main"
        etree.SubElement(ext, f"{{{ns}}}creationId", nsmap={"a16": ns},
                         id="{C2F63414-574E-4483-AAD1-5D2F55992DD6}")
        return obj

    def end(self, footer=True):
        if not any(shape.name == "!!hero_device" for shape in self.shapes):
            x, y, w, angle = {
                4: (1190, -117, 324, -6), 5: (1241, -143, 390, -10),
                6: (490, 663, 179, -3), 7: (1386, 565, 318, 7),
                8: (698, 551, 280, 3), 10: (1320, -141, 270, 0),
                11: (1190, 166, 270, -7),
            }[self.number]
            self.anchor_device(x,y,w,angle)
        if footer:
            self.footer()
        transition(self.slide, PAGE_DURATIONS[self.number-1], morph=self.number > 1)
        self.build.apply(self.slide)
        lines = [self.notes, "", "Источники", "IThub.pptx, предоставленный исходник содержания."]
        lines.extend(PHOTO_SOURCES[key] for key in self.sources)
        lines.append("Ноутбук: Jakub Zerdzicki, Pexels — https://www.pexels.com/photo/modern-workspace-with-laptop-and-smartphone-38164328/")
        if self.sources:
            lines.append("Условия использования фотографий: https://www.pexels.com/license/")
        self.slide.notes_slide.notes_text_frame.text = "\n".join(lines)


def cover(deck):
    s = Scene(deck, 1, "", notes="Представляем проект команды № 3 «Смешарики». "
              "Мокап иллюстрирует концепцию интерфейса. Авторы: Асан Шабатыров, Артём Манукян, "
              "Артём Куликов, Насрулла Магомедов.")
    s.background(texture=True)
    s.sources = ("silk", "campus-event", "students", "project-team")
    s.shape("Тень левой стороны", 0, 0, 580, 900, BG, opacity=33)
    outer = s.shape("!!portal_rim", 811, 112, 646, 646, "061228", "2563FF", 2.2, 72, MSO_SHAPE.DIAMOND)
    inner = s.shape("!!portal_inner", 841, 142, 586, 586, None, "5BD1FF", 1.15,
                    kind=MSO_SHAPE.DIAMOND)
    glow(outer, BLUE, 58, 21)
    glow(inner, CYAN, 42, 16)
    device = s.anchor_device(731, 124, 811, -5)
    mark = s.image("!!brand_logo", "logos/socialnet-blue.png", 89, 84, 55, 55)
    s.caption("КОМАНДА № 3 «СМЕШАРИКИ»", 164, 104, 493, MUTED, "Команда")
    title = s.text("Title", "IThub", 80, 207, 620, 155, 87, font=DISPLAY, tracking=-3.6)
    name = s.text("Название / Socialnet", "Socialnet", 81, 343, 634, 132, 62,
                  ICE, DISPLAY, tracking=-2.9)
    sub = s.text("Subtitle", "Жизнь колледжа\nв одном месте", 91, 505, 530, 112,
                 26, WHITE, bold=True, spacing=1.16)
    sep = s.line("Линия обложки", 91, 732, 1510, 732, "35578E", 1.1)
    topics = []
    for x, label in ((91, "Мероприятия"), (354, "Идеи"), (544, "Проекты")):
        topics.append(s.text(f"Направление / {label}", label, x, 764, 234, 40, 15, ICE, bold=True))
    for x in (318, 507):
        s.shape("Разделитель", x, 774, 8, 8, CYAN, kind=MSO_SHAPE.DIAMOND)
    s.build.add(outer, 0, 890, "zoom", scale=21, rotate=-19)
    s.build.add(inner, 95, 820, "zoom", scale=27, rotate=17)
    s.build.add(device, 360, 960, "fly", dx=.59, dy=.22)
    s.build.add(mark, 100, 440, "zoom", scale=50)
    for i, shape in enumerate([title, name, sub, sep, *topics]):
        s.build.add(shape, 220 + i*103, 425, "fade")
    s.end(footer=False)


FLOW = [
    ("events", "Мероприятия", "Воркшоп по дизайну", "Дата, место и форма записи", "Записаться"),
    ("ideas", "Идеи", "Клуб настольных игр", "Предложение и поддержка студентов", "Предложить идею"),
    ("projects", "Проекты", "Команда приложения", "Описание проекта и открытые роли", "Найти команду"),
]


def problem(deck):
    s = Scene(deck, 2, "ПРОБЛЕМА", notes="Вымышленный сценарий из исходной презентации. "
              "Предложение о клубе настольных игр и поиск дизайнера показывают разрыв между чатами.")
    s.background(mood="low")
    s.anchor_device(1070, -115, 465, -9)
    s.shape("!!portal_rim", 918, 238, 518, 518, None, "2054A3", 1.35,
            kind=MSO_SHAPE.DIAMOND, rotation=14)
    s.shape("!!portal_inner", 952, 272, 450, 450, None, "15326A", .85,
            kind=MSO_SHAPE.DIAMOND, rotation=14)
    s.caption("ПРОБЛЕМА", 88, 59, name="Раздел")
    s.text("Title", "Событие уже завтра.\nА где ссылка?", 86, 145, 835, 174,
           35.5, font=DISPLAY, tracking=-.95, spacing=1.05)
    s.text("Subtitle", "Вымышленный сценарий\nиз жизни студента", 90, 354, 550, 76,
           21, MUTED, spacing=1.18)
    bullets = [
        "Объявления о событиях теряются в чатах.",
        "Непонятно, куда предложить идею.",
        "Сложно найти команду для проекта."
    ]
    for i, text in enumerate(bullets):
        y = 486 + 66*i
        s.shape(f"Маркер проблемы {i+1}", 91, y+12, 10, 10, CYAN, kind=MSO_SHAPE.DIAMOND)
        s.text(f"Проблема {i+1}", text, 119, y, 615, 38, 17)
    small_messages = [
        (1120, 115, 267, 66, "Ссылка была выше…"),
        (784, 703, 296, 60, "Сообщение потерялось…")
    ]
    for i, (x, y, w, h, content) in enumerate(small_messages):
        box = s.round("Фоновый чат", x, y, w, h, "0D1F3E", "253F6D", opacity=82)
        note = s.text("Сообщение", content, x+19, y+19, w-38, 29, 12, MUTED)
        s.build.add(s.group("Чат / уточнение", box, note), 90+i*143, 570, "fly",
                    dx=.31 if i==0 else .19, dy=-.17 if i==0 else .23)
    chat = [
        (881, 200, 465, 133, -6, "ЧАТ МЕРОПРИЯТИЙ", "«Когда воркшоп?\nГде посмотреть дату?»"),
        (1055, 360, 453, 135, 5, "ЧАТ ПРЕДЛОЖЕНИЙ", "«Давайте сделаем клуб\nнастольных игр?»"),
        (922, 548, 515, 136, -4, "ЧАТ ПРОЕКТОВ", "«Ищу дизайнера в команду»")
    ]
    for i, (x, y, w, h, rot, label, quote) in enumerate(chat):
        key = FLOW[i][0]
        tray = s.round(f"!!card_{key}", x, y, w, h, "0B1C3B", "3262A2", .14, 97)
        tray.rotation = rot % 360
        message = s.group(f"Сообщение / {key}",
                          s.caption(label, x+24, y+17, w-45, ICE),
                          s.text("Цитата", quote, x+24, y+51, w-46, 65, 17, WHITE, bold=True),
                          rotation=rot)
        # Cards remain visible during Morph. Their independent contents settle on entry.
        s.build.add(message, 25+115*i, 310, "fade")
    s.end()


def solution(deck):
    s = Scene(deck, 3, "РЕШЕНИЕ", ("students", "project-team", "campus-event"), notes="Главная страница показана схематично. "
              "Примеры «Воркшоп по дизайну», «Клуб настольных игр» и «Команда приложения» иллюстративные.")
    s.background()
    # These photo layers travel independently into the audience scene.
    s.image("!!campus_students", "images/students.jpg", 1668, 212, 408, 236)
    s.image("!!campus_projects", "images/project-team.jpg", 1684, 436, 231, 153)
    s.image("!!campus_event", "images/campus-event.jpg", 1700, 610, 245, 160)
    s.shape("!!portal_rim", 961, 257, 502, 502, None, "174077", .85, kind=MSO_SHAPE.DIAMOND)
    s.shape("!!portal_inner", 979, 275, 466, 466, None, "102750", .7, kind=MSO_SHAPE.DIAMOND)
    s.caption(s.section, 88, 59, name="Раздел")
    s.text("Title", "Один сервис\nдля кампуса", 87, 144, 551, 158,
           40, font=DISPLAY, tracking=-1.9, spacing=1.01)
    s.text("Subtitle", "IThub помогает ориентироваться\nво внеучебной жизни колледжа.", 90, 325, 544, 82,
           19.5, MUTED, spacing=1.16)
    for i, (label, text) in enumerate([
        ("Мероприятия", "Найти событие и записаться"),
        ("Идеи", "Предложить идею для колледжа"),
        ("Проекты", "Собрать команду для проекта")
    ]):
        y = 452 + 101*i
        s.line(f"Линия / {label}", 90, y, 570, y, EDGE, .9)
        s.text(f"Действие / {label}", text, 90, y+25, 590, 45, 17.5, WHITE, bold=True)

    frame = s.round("Оболочка макета", 669, 153, 848, 582, "070F22", "426DA7", .044, 99)
    glow(frame, BLUE, 17, 15)
    s.poly("Светлая кромка", [(703,153),(1103,153),(1119,156),(703,156)], CYAN, opacity=65)
    s.image("Марка в интерфейсе", "logos/socialnet-blue.png", 701, 178, 30, 30)
    s.text("Название в интерфейсе", "IThub", 743, 179, 152, 40, 14, WHITE, BODY, True)
    for i, (text, x, w) in enumerate([("Главная", 866, 95), ("Мероприятия", 968, 135),
                                     ("Идеи", 1110, 59), ("Проекты", 1172, 90),
                                     ("Профиль", 1270, 95), ("Настройки", 1374, 102)]):
        s.text(f"Навигация / {text}", text, x, 186, w, 24, 10.5, ICE if i==0 else MUTED, BODY, i==0)
    s.line("Разделитель меню", 670, 232, 1516, 232, "243F70", .85)
    s.text("Заголовок в интерфейсе", "Что происходит в кампусе", 702, 259, 785, 49, 23,
           WHITE, BODY, True)
    for i, (key, label, example, detail, action) in enumerate(FLOW):
        y = 326 + 120*i
        box = s.round(f"!!card_{key}", 703, y, 780, 103, "0A1B3B", "2B5189", .12)
        s.badge(f"0{i+1}", 725, y+31, width=47)
        label_shape = s.caption(label.upper(), 789, y+15, 310, ICE)
        example_shape = s.text("Пример", example, 789, y+40, 459, 35, 16.5, WHITE, BODY, True)
        detail_shape = s.text("Описание примера", detail, 789, y+72, 462, 22, 11.5, MUTED)
        s.round(f"Кнопка / {action}", 1271, y+31, 188, 42, "15366D", "2C5DAD", .23)
        action_shape = s.text("Текст кнопки", action, 1273, y+42, 184, 28, 11.5, WHITE, BODY, True, PP_ALIGN.CENTER)
        s.build.add(s.group(f"Детали / {label}", label_shape, example_shape, detail_shape, action_shape),
                    35+94*i, 280, "fade")
    s.text("Подпись к макету", "Схематичный макет главной страницы", 703, 759, 786, 28,
           11, MUTED)
    s.end()


def audience(deck):
    s = Scene(deck, 4, "ЦЕЛЕВАЯ АУДИТОРИЯ", ("students", "project-team", "campus-event"),
              "Первокурсники — основная аудитория. Другие сценарии относятся к студентам с проектами, "
              "студсовету и организаторам. Стоковые фотографии иллюстрируют сценарии.")
    s.background()
    s.caption(s.section, 88, 59, name="Раздел")
    s.text("Title", "Кому нужен\nIThub", 88, 121, 650, 200, 47, font=DISPLAY,
           tracking=-1.4, spacing=.99)
    for i, (head, detail) in enumerate([
        ("Первокурсники", "Найти первое мероприятие\nи включиться в жизнь колледжа."),
        ("Студенты с проектами", "Показать работу и найти\nучастников в команду."),
        ("Студсовет и организаторы", "Собрать участников событий\nи увидеть предложения студентов.")
    ]):
        y = 333 + 140*i
        s.line(f"Разделитель / {head}", 89, y, 658, y, "284472", 1)
        s.badge(f"0{i+1}", 90, y+22, width=48)
        s.text(f"Аудитория / {head}", head, 158, y+19, 506, 42, 19, WHITE, bold=True)
        s.text(f"Сценарий / {head}", detail, 158, y+62, 494, 77, 15.5, MUTED, spacing=1.13)
    for i, (name, asset, x, y, w, h, center) in enumerate([
        ("!!campus_students", "images/students.jpg", 717, 142, 504, 590, (.55,.46)),
        ("!!campus_projects", "images/project-team.jpg", 1231, 142, 281, 290, (.49,.56)),
        ("!!campus_event", "images/campus-event.jpg", 1231, 442, 281, 290, (.36,.62))
    ]):
        photo = s.image(name, asset, x, y, w, h, center)
        if i == 0:
            s.build.add(photo, 0, 650, "wipe")
        s.shape("Тонировка снимка", x, y+h-62, w, 62, BG, opacity=72)
        mark = s.badge(f"0{i+1}", x+21, y+h-53)
        s.build.add(mark, 110+135*i, 300, "zoom", scale=65)
    s.poly("Диагональная кромка фотопанели", [(717,142),(797,142),(717,222)], BG)
    s.line("Контур фотопанели", 717, 222, 797, 142, "4D99EA", 1.15)
    s.poly("Затвор между снимками", [(1221,347),(1231,337),(1231,545),(1221,555)], "3C85FA")
    s.text("Статус аудитории", "Основная аудитория", 718, 756, 689, 42, 13, ICE, bold=True)
    s.end()


def advantages(deck):
    s = Scene(deck, 5, "ПРЕИМУЩЕСТВА И SWOT", ("silk",),
              "Пилот проверит гипотезу о том, что студентам и организаторам проще действовать через единый сервис.")
    s.background(mood="low", texture=True)
    s.header("Проще найти и присоединиться", size=40)
    s.text("Польза для студента", "Студент быстрее находит, куда\nпойти, кому предложить идею\nи с кем начать проект.",
           89, 260, 561, 118, 20, WHITE, spacing=1.17)
    s.text("Польза для организатора", "Организатору проще\nсобрать участников.", 89, 396, 558, 81,
           20, WHITE, spacing=1.17)
    s.caption("ПРОВЕРИМ НА ПИЛОТЕ", 90, 546)
    for i, text in enumerate(["Время поиска мероприятия", "Число записей", "Число заявок в команды"]):
        y = 593 + i*57
        s.shape(f"Маркер {i+1}", 92, y+10, 8, 8, CYAN, kind=MSO_SHAPE.DIAMOND)
        s.text(f"Показатель / {text}", text, 117, y, 533, 38, 16, MUTED)
    matrix = [
        ("S", "Сильные стороны", "Три понятных студенческих\nсценария в одном сервисе."),
        ("W", "Слабые стороны", "Ценность зависит от того,\nкак часто обновляются\nмероприятия и проекты."),
        ("O", "Возможности", "Пилот со студсоветом,\nорганизаторами и лидерами\nпроектных команд."),
        ("T", "Угрозы", "Студенты привыкли к чатам.\nОрганизаторы могут и дальше\nпубликовать только там.")
    ]
    for i, (letter, head, body) in enumerate(matrix):
        x, y = 664+(i%2)*432, 237+(i//2)*277
        block = s.cut(f"Панель SWOT / {letter}", x, y, 414, 257, "071027", "233D68", opacity=96)
        character = s.text(f"SWOT / {letter}", letter, x+25, y+20, 136, 92, 44, ICE,
                           DISPLAY, tracking=-1.1)
        s.line("Кромка панели", x+25, y+105, x+388, y+105, "315B91", .9)
        title = s.text("Panel heading", head, x+25, y+123, 365, 40, 17, WHITE, bold=True)
        copy = s.text("Текст SWOT", body, x+25, y+168, 372, 84, 14, MUTED, spacing=1.12)
        panel = s.group(f"SWOT / блок {letter}", block, character, title, copy)
        s.build.add(panel, 90+i*135, 470, "fly", dx=-.075 if i%2==0 else .075,
                    dy=-.055 if i<2 else .055)
    s.end()


def business(deck):
    s = Scene(deck, 6, "БИЗНЕС-МОДЕЛЬ", notes="Предлагаемая модель B2B. Первый шаг — бесплатный "
              "пилот в одном кампусе. Стоимость лицензии обсуждается после успешного пилота.")
    s.background(mood="low")
    s.header("Колледж оплачивает лицензию", "Предлагаемая модель B2B", 39)
    s.line("Связь / доступ", 409, 439, 690, 439, "388BFA", 2)
    s.line("Связь / лицензия", 910, 439, 1194, 439, "388BFA", 2)
    access_arrow = s.shape("Направление доступа", 459, 427, 23, 23, ICE, kind=MSO_SHAPE.CHEVRON, rotation=180)
    payment_arrow = s.shape("Направление оплаты", 1102, 427, 23, 23, ICE, kind=MSO_SHAPE.CHEVRON, rotation=180)
    access = s.caption("БЕСПЛАТНО", 452, 399, 202)
    payment = s.caption("ОПЛАТА ЛИЦЕНЗИИ", 969, 399, 219)

    left = s.cut("Пользователи / контур", 89, 346, 323, 216, "0A1D40", "3865A4", cut=24, opacity=98)
    ltext = s.text("Пользователи", "Студенты", 112, 389, 288, 62, 24, WHITE, DISPLAY, tracking=-.55)
    ldetail = s.text("Что получают студенты", "Мероприятия, идеи\nи проекты кампуса", 113, 462, 290, 76,
                     16, MUTED, spacing=1.15)
    right = s.cut("Клиент / контур", 1191, 346, 321, 216, "0A1D40", "3865A4", cut=24, opacity=98)
    rtext = s.text("Клиент", "Колледж", 1216, 389, 285, 62, 24, WHITE, DISPLAY, tracking=-.55)
    rdetail = s.text("Договорённость", "Лицензия для кампуса\nпосле успеха пилота",
                     1216, 462, 285, 76, 15.5, MUTED, spacing=1.15)
    rim = s.shape("!!platform_core", 670, 309, 260, 260, "102B5D", "59C9FF", 2.25, 100,
                  MSO_SHAPE.DIAMOND)
    glow(rim, BLUE, 42, 18)
    s.image("!!platform_mark", "logos/socialnet-blue.png", 770, 375, 60, 60)
    s.text("Платформа", "IThub", 712, 451, 177, 52, 23, WHITE, DISPLAY, align=PP_ALIGN.CENTER)
    s.line("Граница расходов", 88, 625, 1513, 625, "365789", 1.15)
    s.caption("ПЕРВЫЙ ШАГ", 89, 653)
    s.text("Пилот", "Бесплатный тест в одном кампусе,\nзатем обсуждение стоимости.",
           89, 694, 666, 75, 16, WHITE, spacing=1.18)
    s.caption("ОСНОВНЫЕ РАСХОДЫ", 810, 653)
    s.text("Расходы", "Хостинг, база данных, поддержка\nи модерация.",
           810, 694, 673, 75, 16, WHITE, spacing=1.18)
    s.build.add(s.group("Пользователи / студенты", left, ltext, ldetail), 60, 540, "fly", dx=-.26)
    s.build.add(s.group("Клиент / колледж", right, rtext, rdetail), 200, 540, "fly", dx=.27)
    s.build.add(s.group("Поток / доступ", access_arrow, access), 390, 320, "fly", dx=.048)
    s.build.add(s.group("Поток / оплата", payment_arrow, payment), 520, 320, "fly", dx=.048)
    s.end()


def proposition(deck):
    s = Scene(deck, 7, "УНИКАЛЬНОЕ ПРЕДЛОЖЕНИЕ", ("coding", "campus-event", "project-team"),
              "Афиша содержит дату, место и запись. Поддержка идей показывает спрос организаторам. "
              "В проектах видны открытые роли и можно отправить заявку в команду.")
    s.background()
    s.image("!!coding_detail", "images/coding.jpg", 725, 0, 875, 900, (.58,.44))
    s.poly("Диагональная маска фотографии", [(0,0),(996,0),(740,900),(0,900)], BG)
    s.poly("Тонировка технической сцены", [(998,0),(1600,0),(1600,900),(742,900)], BG, opacity=61)
    s.poly("Граница диагонали", [(987,0),(1000,0),(742,900),(729,900)], "17366A", opacity=68)
    s.caption(s.section, 88, 59, name="Раздел")
    s.text("Title", "Одна точка\nвхода", 86, 149, 685, 214, 55, WHITE, DISPLAY,
           tracking=-2.3, spacing=1.06)
    s.text("Subtitle", "Во внеучебную\nжизнь колледжа", 92, 378, 575, 104, 26, ICE, BODY,
           bold=True, spacing=1.08)
    s.text("Подход", "Актуальная информация собрана\nв одном месте. Можно сразу\nвыбрать событие, поддержать идею\nили подать заявку в команду.",
           92, 528, 573, 151, 17.5, MUTED, spacing=1.19)
    for j, y in enumerate((255,447,639)):
        s.line(f"Ветвь {j+1} / от IThub", 801, 447, 954, y, "45A2FC", 1.35)
        s.line(f"Ветвь {j+1} / до панели", 954, y, 1004, y, "45A2FC", 1.35)
        s.shape(f"Узел {j+1}", 949, y-5, 10, 10, ICE, kind=MSO_SHAPE.DIAMOND)
    core = s.shape("!!platform_core", 667, 318, 258, 258, "0B234D", "5FCFFF", 2.4, 100,
                   MSO_SHAPE.DIAMOND, rotation=9)
    glow(core, CYAN, 42, 17)
    s.image("!!platform_mark", "logos/socialnet-blue.png", 765, 391, 63, 63)
    s.text("Платформа", "IThub", 722, 465, 150, 43, 19.5, WHITE, DISPLAY, align=PP_ALIGN.CENTER)
    for i, (head, detail, thumb) in enumerate([
        ("Мероприятия", "Афиша с датой,\nместом и записью", "campus-event"),
        ("Идеи", "Поддержка предложений\nпоказывает спрос", None),
        ("Проекты", "Открытые роли и заявки\nв конкретные команды", "project-team")
    ]):
        y = 178+192*i
        tray = s.cut(f"Направление / {head}", 1001, y, 511, 154, "091B3B", "4778AD", opacity=99)
        a = s.text("Panel heading", head, 1026, y+28, 347, 46, 19, WHITE, bold=True)
        b = s.text("Действие", detail, 1026, y+79, 338, 63, 14.5, MUTED, spacing=1.13)
        elements = [tray, a, b]
        if thumb:
            photo = s.image(f"Фото / {head}", f"images/{thumb}.jpg", 1386, y+25, 103, 103, (.46,.58))
            elements.append(photo)
        else:
            d = s.shape("Отклик на предложение", 1400, y+41, 74, 74, "102B5D", "3676C4", 1.3,
                        kind=MSO_SHAPE.DIAMOND)
            k = s.text("Символ действия", "+", 1400, y+51, 74, 59, 27, ICE, BODY,
                       True, PP_ALIGN.CENTER)
            elements.extend((d,k))
        s.build.add(s.group(f"Блок / {head}", *elements), 90+i*150, 480, "fly", dx=.33)
    s.end()


def metrics(deck):
    s = Scene(deck, 8, "КЛЮЧЕВЫЕ МЕТРИКИ", ("silk", "coding"),
              "Все пять значений — плановые пороги, а не фактические результаты. "
              "Пилот рассчитан на 100 зарегистрированных студентов и четыре недели.")
    s.background(texture=True)
    s.image("!!coding_detail", "images/coding.jpg", 779, -644, 875, 640)
    s.shape("!!platform_core", 665, -278, 248, 248, "0B234D", "5FCFFF", 2.4, 100,
            MSO_SHAPE.DIAMOND, rotation=0)
    s.image("!!platform_mark", "logos/socialnet-blue.png", 760, -204, 59, 59)
    s.caption("ЦЕЛИ ПИЛОТА", 88, 59)
    s.text("Title", "Пять целей пилота", 88, 105, 870, 86, 39, font=DISPLAY, tracking=-1.2)
    s.text("Subtitle", "4 недели, 100 зарегистрированных студентов", 89, 205, 920, 60, 17.5, MUTED)
    s.anchor_device(872, -96, 620, -2)
    for i, (num, label, meaning, x, y, w) in enumerate([
        ("≥ 50%", "Активные за неделю", "Доля участников пилота", 90, 373, 429),
        ("≤ 60 сек", "Поиск мероприятия", "Медианное время задачи", 1042, 375, 468),
        ("≥ 30", "Записи на события", "Количество записей", 174, 612, 350),
        ("≥ 10", "Новые идеи", "Опубликованные предложения", 617, 655, 365),
        ("≥ 10", "Заявки в команды", "Отправленные заявки", 1071, 608, 402),
    ]):
        tray = s.cut("!!analysis_panel" if i==0 else f"Фон / {label}", x,y,w,145,
                     "07142C","1B4279",cut=16,opacity=94)
        number = s.text("Цель / "+label, num,x+18,y+12,w-33,61,33,ICE,DISPLAY,tracking=-.65)
        heading = s.text("Метрика", label,x+19,y+80,w-34,35,15.5,WHITE,bold=True)
        detail = s.text("Определение",meaning,x+19,y+111,w-34,30,11.5,MUTED)
        if i==0:
            s.build.add(s.group("Число и подписи", number,heading,detail),90,520,"fly",dy=.17)
        else:
            s.build.add(s.group("Цель пилота / "+label,tray,number,heading,detail),
                        110+i*105,510,"fly",dy=.17)
    s.end()


def evaluation(deck):
    s = Scene(deck, 9, "ОЦЕНКА РЕЗУЛЬТАТА",
              notes="Сравним привычный способ поиска с использованием IThub. Для замера времени до и после "
                    "пилота используем одну группу из 20 студентов. Отзывы собираем после пилота.")
    s.background()
    s.header("Как оценим результат", "Сравним поиск события в чатах и в IThub. После пилота соберём отзывы.", 44)
    y = 333
    s.line("!!timeline_rail", 103, y, 1496, y, "294F85", 2.2)
    traced = s.line("Проявление шкалы", 103, y, 1496, y, "429CFD", 1.35)
    glow(traced, BLUE, 33, 7)
    s.build.add(traced, 30, 690, "wipe")
    for i, (phase, key, detail) in enumerate([
        ("ДО ПИЛОТА", "20 студентов", "Замеряем время поиска\nсобытия в обычных чатах."),
        ("ВО ВРЕМЯ ПИЛОТА", "4 недели", "По журналу действий считаем\nактивность, записи, идеи\nи заявки в команды."),
        ("ПОСЛЕ ПИЛОТА", "Повторный тест", "Те же 20 студентов выполняют\nзадачу в IThub. Собираем отзывы.")
    ]):
        x = 89 + i*480
        point = s.shape(f"!!timeline_pin_{i}", x, y-15, 30, 30, "102C62", ICE, 1.6,
                        kind=MSO_SHAPE.DIAMOND)
        glow(point, BLUE, 43, 10)
        a = s.caption(phase, x, 379, 455)
        b = s.text("Этап оценки", key, x, 422, 462, 68, 27, WHITE, DISPLAY, tracking=-.7)
        c = s.text("Метод оценки", detail, x, 507, 458, 119, 16, MUTED, spacing=1.2)
        s.build.add(s.group("Шаг / " + phase, a, b, c), 80+i*165, 490, "fly", dy=.12)
    s.cut("!!analysis_panel", 89, 666, 1423, 112, "092453", "3872B0", cut=26)
    value = s.text("Критерий / порог", "4 из 5", 114, 688, 228, 83, 37, ICE, DISPLAY, tracking=-1.2)
    a = s.text("Критерий успеха", "Минимум для успеха при отсутствии критических ошибок", 365, 688, 1112, 49,
               19, WHITE, bold=True)
    b = s.text("Повторный тест", "Иначе исправляем проблемы и повторяем тест.", 367, 733, 1110, 30, 14, MUTED)
    s.build.add(s.group("Условие продолжения", value, a, b), 575, 405, "fade")
    s.end()


def roadmap(deck):
    s = Scene(deck, 10, "ДОРОЖНАЯ КАРТА", ("silk", "lab"),
              "План на 10 недель: 1–2 подготовка, 3–5 разработка MVP, 6–9 пилот, 10 решение о запуске.")
    s.background(texture=True)

    s.header("10 недель до решения о запуске", size=39.5)
    y = 467
    s.line("!!timeline_rail", 105, y, 1505, y, "2A4F8B", 2)
    phases = [
        ("1–2 нед.", "Подготовка", "Опрос студентов,\nтребования и прототип.", 90),
        ("3–5 нед.", "MVP", "Мероприятия, идеи,\nпроекты и базовая\nадминка.", 442),
        ("6–9 нед.", "Пилот", "Тест со 100 студентами,\nсбор метрик и отзывов.", 797),
        ("10 нед.", "Решение", "Исправления, выводы\nи план следующего этапа.", 1151),
    ]
    points = [105, 385, 805, 1365, 1505]
    for x in (416, 769, 1123):
        s.line("Граница этапов", x, 540, x, 726, "284472", .7)
    for week in range(11):
        x = 105 + week*140
        if x not in points:
            s.line(f"Деление недели {week}", x, 467, x, 481, "5279A7", .9)
    for i, (time, title, detail, x) in enumerate(phases):
        start, stop = points[i], points[i+1]
        scale = s.shape(f"Длительность / {time}", start+1, 441, stop-start-6, 10,
                        ["2459B2", "286EDE", "4285FF", CYAN][i])
        s.build.add(scale, 40+i*155, 410, "wipe")
        pin = s.shape(f"!!timeline_pin_{i}", start-14, y-14, 28, 28, "103468", ICE, 1.55,
                      kind=MSO_SHAPE.DIAMOND)
        glow(pin, CYAN, 34, 9)
        time_shape = s.text(f"Период / {title}", time, start - 7 if i<3 else 1266, 371, 205, 51,
                            18, ICE, BODY, True, PP_ALIGN.RIGHT if i==3 else PP_ALIGN.LEFT)
        a = s.text(f"Этап / {title}", title, x, 541, 351, 78, 24, WHITE, DISPLAY, tracking=-.62)
        b = s.text(f"Работы / {title}", detail, x, 622, 350, 119, 15.5, MUTED, spacing=1.20)
        s.build.add(s.group(f"Дорожная карта / {title}", a, b, time_shape),
                    130+i*143, 475, "fly", dy=.105)
    s.end()


def team(deck):
    s = Scene(deck, 11, "КОМАНДА И РЕСУРСЫ", ("lab",),
              "Предлагаемое распределение ролей команды № 3 «Смешарики» для разработки и запуска пилота.")
    s.background(mood="low")
    s.anchor_device(1050, 4, 491, 4)
    
    s.poly("Перекрытие фотосцены", [(0,0),(1016,0),(808,451),(0,451)], BG)
    s.poly("Грань фотосцены", [(1004,0),(1016,0),(808,451),(796,451)], "2357A6", opacity=80)
    s.caption(s.section, 88, 59, name="Раздел")
    s.text("Title", "Готовимся\nк запуску пилота", 87, 124, 850, 195, 44, WHITE, DISPLAY,
           tracking=-1.75, spacing=1.05)
    s.text("Subtitle", "Команда № 3 «Смешарики»", 91, 328, 696, 49, 22, ICE, BODY, True)
    s.caption("ПРЕДЛАГАЕМОЕ РАСПРЕДЕЛЕНИЕ РОЛЕЙ", 90, 405, 690, MUTED)
    s.cut("Панель ресурсов", 808, 359, 706, 419, "081A37", "416C9E", cut=29, opacity=99)
    s.text("Panel heading", "Что потребуется", 840, 395, 593, 65, 26, WHITE, DISPLAY, tracking=-.65)
    for i, (name, role) in enumerate([
        ("Асан Шабатыров", "Frontend, интерфейс"),
        ("Артём Манукян", "Дизайн-менеджмент"),
        ("Артём Куликов", "Тимлид, спикер"),
        ("Насрулла Магомедов", "Тестирование")
    ]):
        y = 461+i*78
        s.line(f"Строка / {name}", 90, y, 748, y, "25446D", .8)
        a = s.text("Имя участника", name, 90, y+19, 407, 49, 19, WHITE, bold=True)
        b = s.text("Роль в команде", role, 453, y+24, 295, 44, 14, MUTED, align=PP_ALIGN.RIGHT)
        s.build.add(s.group("Участник / " + name, a, b), 45+i*100, 345, "fade")
    for i, (name, detail) in enumerate([
        ("Разработка", "Figma, GitHub, сервер и база данных"),
        ("Доступ к кампусу", "Студсовет и организаторы событий"),
        ("Тестирование", "100 студентов и 4 недели пилота"),
        ("Поддержка", "Время команды и ответственный\nмодератор")
    ]):
        y = 468+i*70
        s.line(f"Строка ресурсов / {name}", 842, y, 1480, y, "38577C", .8)
        s.text("Ресурс", name, 842, y+17, 256, 42, 13.5, ICE, bold=True)
        s.text("Описание ресурса", detail, 1082, y+17, 401, 51, 12, WHITE)
    s.end()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "IThub_Cinematic.pptx")
    option = parser.add_mutually_exclusive_group()
    option.add_argument("--fonts-from", type=Path, help="directory of EOT faces or original cinematic PPTX")
    option.add_argument("--compatible-fonts", action="store_true", help="use Arial Bold and Arial")
    args = parser.parse_args()
    default_font_deck = Path(__file__).resolve().parents[1] / "IThub_Cinematic.pptx"
    font_source = args.fonts_from
    if font_source is None and not args.compatible_fonts and default_font_deck.is_file():
        font_source = default_font_deck
    deck = Presentation()
    if font_source is not None:
        FONT_FAMILIES.update({DISPLAY: "Unbounded", BODY: "Manrope"})
        embed_fonts(deck, read_fonts(font_source))
    deck.slide_width, deck.slide_height = u(W), u(H)
    deck.core_properties.title = "IThubSocialnet"
    deck.core_properties.subject = "Проект студенческой платформы и план кампусного пилота"
    deck.core_properties.author = "Команда № 3 «Смешарики»"
    deck.core_properties.keywords = "IThubSocialnet, студенты, пилот, Morph"
    for make in (cover, team, problem, solution, audience, advantages, business, proposition,
                 metrics, evaluation, roadmap):
        make(deck)
    args.output.parent.mkdir(exist_ok=True, parents=True)
    deck.save(args.output)


if __name__ == "__main__":
    main()

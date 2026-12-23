"""Rebuild the decorative light and composite the UI into the generated device artwork."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent / "assets"
PHOTO = ROOT / "images"
FONT_PATHS = (Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
              Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"))


def draw_glow():
    y, x = np.mgrid[0:640, 0:768]
    core = np.exp(-(((x-405)/245)**2 + ((y-321)/220)**2)*1.77)
    spill = np.exp(-(((x-499)/200)**2 + ((y-302)/209)**2)*2.1)
    filament = np.exp(-(((y-378+.33*(x-430))/60)**2+((x-430)/236)**2)*1.9)
    alpha = np.clip((core*.51 + spill*.20 + filament*.13)*255, 0, 174)
    data = np.dstack((
        12 + 10*core, 31 + 48*spill + 23*filament, 82 + 111*core + 32*filament, alpha
    )).astype(np.uint8)
    Image.fromarray(data).save(ROOT / "textures/blue-light.png")


def interface(phone=False):
    width, height = (486, 1040) if phone else (1280, 790)
    image = Image.new("RGB", (width, height), "#070E20")
    draw = ImageDraw.Draw(image)

    def label(text, at, size, color="#F5F7FF", bold=False):
        font = ImageFont.truetype(str(FONT_PATHS[bold]), size)
        draw.text(at, text, font=font, fill=color, anchor="lt")

    def box(coords, radius, fill, outline=None, border=1):
        draw.rounded_rectangle(coords, radius, fill, outline, border)

    def photo(name, x, y, w, h):
        with Image.open(PHOTO / f"{name}.jpg") as source:
            crop = ImageOps.fit(source, (w,h), centering=(.5,.51))
        mask = Image.new("L", (w, h))
        ImageDraw.Draw(mask).rounded_rectangle((0,0,w,h), 17, 255)
        image.paste(crop, (x, y), mask)

    badge = Image.open(ROOT/"logos/socialnet-blue.png").convert("RGBA").resize((58,58))
    image.paste(badge, (31,59 if phone else 25), badge)
    label("IThub", (107,75 if phone else 39), 35, bold=True)
    label("Кампус", (36,168) if phone else (58,157), 58 if phone else 70, bold=True)
    label("Мероприятия, идеи и проекты", (38,249) if phone else (62,250),
          25 if phone else 27, "#A9BDDD")
    if not phone:
        for i, caption in enumerate(("Главная", "Мероприятия", "Идеи", "Проекты")):
            label(caption, (359 + 201*i,47), 22, "#74D6FF" if i==0 else "#BBC8DF", i==0)
        draw.line((0,109,width,109), fill="#274A80", width=2)
    entries = [
        ("МЕРОПРИЯТИЯ", "Воркшоп по дизайну", "campus-event", "Записаться"),
        ("ИДЕИ", "Клуб настольных игр", "students", "Поддержать идею"),
        ("ПРОЕКТЫ", "Команда приложения", "project-team", "Найти команду"),
    ]
    for i, (head, headline, pic, action) in enumerate(entries[:2] if phone else entries):
        x, y, w = (31, 309+i*308, 424) if phone else (57+i*393, 328, 375)
        box((x,y,x+w,y+(281 if phone else 396)), 23, "#0D2246", "#2B5189", 2)
        photo(pic, x+13,y+13,w-26,141 if phone else 204)
        label(head, (x+21,y+(171 if phone else 233)), 18, "#75D5FF", True)
        label(headline, (x+21,y+(204 if phone else 273)), 26 if phone else 29, bold=True)
        if not phone:
            box((x+21,y+328,x+w-21,y+374), 11, "#2563FF")
            label(action, (x+35,y+340), 21, bold=True)
    if phone:
        box((31,943,455,997), 13, "#2563FF")
        label("Лента кампуса", (55,958), 23, bold=True)
    return image


def quad(mask):
    """Fit the four straight display edges while excluding rounded corners."""
    ys, xs = np.nonzero(mask)
    ymin, ymax, xmin, xmax = ys.min(), ys.max(), xs.min(), xs.max()

    def fit_vertical(side):
        data = []
        for y in range(int(ymin+(ymax-ymin)*.22), int(ymin+(ymax-ymin)*.78)):
            row = np.flatnonzero(mask[y])
            if len(row):
                data.append((y, row[0 if side=="left" else -1]))
        return np.polyfit(*np.array(data).T, 1)

    def fit_horizontal(side):
        data = []
        for x in range(int(xmin+(xmax-xmin)*.30), int(xmin+(xmax-xmin)*.71)):
            col = np.flatnonzero(mask[:,x])
            if len(col):
                data.append((x, col[0 if side=="top" else -1]))
        return np.polyfit(*np.array(data).T, 1)

    def intersect(vertical, horizontal):
        a,b = vertical
        c,d = horizontal
        x = (a*d+b)/(1-a*c)
        return x, c*x+d

    left, right = fit_vertical("left"), fit_vertical("right")
    top, bottom = fit_horizontal("top"), fit_horizontal("bottom")
    return [intersect(left,top), intersect(right,top), intersect(right,bottom), intersect(left,bottom)]


def perspective(src, dest, corners):
    rows, values = [], []
    for (x,y), (u,v) in zip(corners, [(0,0),(src.width-1,0),(src.width-1,src.height-1),(0,src.height-1)]):
        rows.extend(([x,y,1,0,0,0,-u*x,-u*y], [0,0,0,x,y,1,-v*x,-v*y]))
        values.extend((u,v))
    coefficients = np.linalg.solve(rows,values)
    return src.transform(dest, Image.Transform.PERSPECTIVE, coefficients,
                         Image.Resampling.BICUBIC, fillcolor="#070E20")



if __name__ == "__main__":
    draw_glow()

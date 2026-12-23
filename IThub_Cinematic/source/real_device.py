"""Composite the project screen into a licensed studio photograph."""
from PIL import Image, ImageOps, ImageEnhance, ImageDraw, ImageFilter
from prepare_art import ROOT, perspective, interface

with Image.open(ROOT / "illustrations/laptop-original.jpg") as source:
    image = ImageOps.exif_transpose(source).convert("RGB")
device_outline = [(103,138),(109,129),(369,113),(375,117),(406,323),
                  (568,379),(570,389),(562,400),(306,455),(289,456),
                  (278,452),(142,384),(137,376)]
screen_outline = [(106,142),(372,124),(401,314),(142,359)]
def mask(points, blur):
    layer = Image.new("L", image.size)
    ImageDraw.Draw(layer).polygon([(x*4, y*4) for x,y in points], fill=255)
    return layer.filter(ImageFilter.GaussianBlur(blur))
base = ImageEnhance.Color(image).enhance(.44)
base = ImageEnhance.Brightness(base).enhance(.88)
screen = interface()
corners = [(x*4,y*4) for x,y in screen_outline]
base.paste(perspective(screen, image.size, corners), (0,0), mask(screen_outline, 1.1))
base.putalpha(mask(device_outline, 1.65))
base.crop(base.getbbox()).resize((1790,1319), Image.Resampling.LANCZOS).save(
    ROOT / "illustrations/laptop.png", optimize=True)

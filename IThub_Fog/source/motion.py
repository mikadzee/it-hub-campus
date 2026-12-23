"""PresentationML timing and Morph. Units are milliseconds and normalized slide offsets."""
from itertools import count
from lxml import etree

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main"
P159 = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"


def q(namespace, name):
    return f"{{{namespace}}}{name}"


def el(parent, name, **attrs):
    return etree.SubElement(parent, q(P, name), **{k: str(v) for k, v in attrs.items()})


def transition(slide, duration, morph=True):
    """Provide a Fade fallback for readers without Morph."""
    alternate = etree.SubElement(slide._element, q(MC, "AlternateContent"),
                                 nsmap={"mc": MC, "p14": P14, "p159": P159})
    choice = etree.SubElement(alternate, q(MC, "Choice"), Requires="p159" if morph else "p14")
    speed = "fast" if duration <= 900 else ("med" if duration <= 1150 else "slow")
    item = el(choice, "transition", spd=speed, advClick=1)
    item.set(q(P14, "dur"), str(duration))
    if morph:
        etree.SubElement(item, q(P159, "morph"), option="byObject")
    else:
        el(item, "fade")
    fallback = etree.SubElement(alternate, q(MC, "Fallback"))
    el(el(fallback, "transition", spd=speed, advClick=1), "fade")


class Timeline:
    """One automatic build per slide. Individual objects stay editable in the Animation Pane."""
    def __init__(self):
        self.items = []

    def add(self, shape, delay=0, duration=400, effect="fade", dx=0, dy=0, scale=44, rotate=0):
        self.items.append((shape.shape_id, delay, duration, effect, dx, dy, scale, rotate))

    def apply(self, slide):
        if not self.items:
            return
        ids = count(1)
        timing = el(slide._element, "timing")
        root = el(el(el(timing, "tnLst"), "par"), "cTn", id=next(ids),
                  dur="indefinite", restart="never", nodeType="tmRoot")
        sequence = el(el(root, "childTnLst"), "seq", concurrent=1, nextAc="seek")
        main = el(sequence, "cTn", id=next(ids), dur="indefinite", nodeType="mainSeq")
        latch = el(el(el(main, "childTnLst"), "par"), "cTn", id=next(ids), fill="hold")
        el(el(latch, "stCondLst"), "cond", delay=0)
        builds = el(latch, "childTnLst")

        for index, (shape, delay, duration, effect, dx, dy, scale, rotate) in enumerate(self.items):
            start = el(el(builds, "par"), "cTn", id=next(ids), fill="hold")
            el(el(start, "stCondLst"), "cond", delay=delay)
            flight = (8 if dx < 0 else 4) if abs(dx) >= abs(dy) else (1 if dy < 0 else 2)
            preset, category, subtype = {
                "fade": (10, "entr", 0), "fly": (2, "entr", flight),
                "zoom": (23, "entr", 0), "wipe": (22, "entr", 8),
            }[effect]
            attrs = dict(id=next(ids), fill="hold", nodeType="afterEffect" if index == 0 else "withEffect",
                         presetID=preset, presetClass=category, presetSubtype=subtype)
            node = el(el(el(start, "childTnLst"), "par"), "cTn", **attrs)
            items = el(node, "childTnLst")

            def behavior(parent, kind, ms, attribute=None, smooth=False, **properties):
                action = el(parent, kind, **properties)
                common = el(action, "cBhvr")
                params = {"decel": 56000, "accel": 14000} if smooth else {}
                clock = el(common, "cTn", id=next(ids), dur=ms, fill="hold", **params)
                el(el(common, "tgtEl"), "spTgt", spid=shape)
                if attribute:
                    el(el(common, "attrNameLst"), "attrName").text = attribute
                return action, clock

            def visibility(value, delay_ms):
                action, clock = behavior(items, "set", 1, "style.visibility")
                el(el(clock, "stCondLst"), "cond", delay=delay_ms)
                el(el(action, "to"), "strVal", val=value)

            visibility("visible", 0)
            if effect in {"fade", "zoom", "wipe"}:
                behavior(items, "animEffect", duration,
                         transition="in", filter="wipe(right)" if effect == "wipe" else "fade")
            if effect == "fly":
                route = f"M {dx:.6f} {dy:.6f} L 0 0 E"
                behavior(items, "animMotion", duration,
                         origin="layout", path=route, pathEditMode="relative",
                         smooth=True)
            if effect == "zoom":
                action, _ = behavior(items, "animScale", duration, smooth=True)
                el(action, "from", x=scale * 1000, y=scale * 1000)
                el(action, "to", x=100000, y=100000)
            if rotate:
                behavior(items, "animRot", duration, smooth=True,
                         **{"from": rotate * 60000, "to": 0})

        for wrapper, event in (("prevCondLst", "onPrev"), ("nextCondLst", "onNext")):
            cond = el(el(sequence, wrapper), "cond", evt=event, delay=0)
            el(el(cond, "tgtEl"), "sldTgt")

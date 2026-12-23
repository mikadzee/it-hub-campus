"""Generate the editable IThubSocialnet presentation."""
from pathlib import Path
import sys
from copy import deepcopy
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from build import Scene, u, rgb, BG, BODY, DISPLAY, FONT_FAMILIES, ASSETS
from fonts import embed_fonts, read_fonts
from motion import transition

INK='0B0D12'; PAPER='141922'; WHITE='EFF1F0'; GRAY='AEB7C0'; SAGE='B4C7BE'
BORDER='39434A'
SWOT=[('S','Сильные стороны','Три понятных студенческих\nсценария в одном сервисе.','426254'),
      ('W','Слабые стороны','Ценность зависит от того,\nкак часто обновляются\nмероприятия и проекты.','76564F'),
      ('O','Возможности','Пилот со студсоветом,\nорганизаторами событий\nи руководителями команд.','53657B'),
      ('T','Угрозы','Студенты привыкли к чатам,\nа организаторы могут\nпродолжать публикации там.','76664F')]
TITLES=['IThubSocialnet','Команда и ресурсы','Проблема','Решение','Аудитория',
        'SWOT','Бизнес-модель','Предложение','Цели пилота','Оценка результата','Дорожная карта']
EMOJI=['💻','🎨','🎙️','🧪']

def assets():
    grid=np.random.default_rng(42).random((10,20))
    coarse=Image.fromarray(np.uint8(grid*255)).resize((1180,720),Image.Resampling.BICUBIC)
    y,x=np.mgrid[0:720,0:1180]
    layer=np.exp(-((x-744)/564)**2-((y-441+.26*(x-600))/158)**2)
    fog=(np.asarray(coarse)/255*.62+.18)*layer
    data=np.dstack((9+47*fog,11+55*fog,16+63*fog)).astype('uint8')
    Image.fromarray(data).save(ASSETS/'textures/fog.jpg',quality=92)
    font=ImageFont.truetype('/System/Library/Fonts/Apple Color Emoji.ttc',160)
    for i,mark in enumerate(EMOJI):
        img=Image.new('RGBA',(192,192))
        ImageDraw.Draw(img).text((12,10),mark,font=font,embedded_color=True)
        img.save(ASSETS/f'icons/emoji-{i}.png')

def text(s,t,x,y,w,fs=17,c=WHITE,b=False,h=89):
    return s.text(t.split('\n')[0],t,x,y,w,h,fs,c,BODY,b,spacing=1.15)

def title(s,t):
    return s.text('Title',t,104,121,1120,174,42,WHITE,DISPLAY,True,tracking=-1.05,spacing=1.02)

def card(s,x,y,w,h,head,body,shade=PAPER):
    return s.group(head,s.round(head,x,y,w,h,shade,BORDER,.075),
                   text(s,head,x+25,y+24,w-50,19,WHITE,True,55),
                   text(s,body,x+25,y+83,w-50,16,GRAY,h=h-83))

def rail(s, n):
    # All eleven cards are siblings in this motion strip, including its off-canvas neighbours.
    for i in range(11):
        x = 1260 if i==n else (-207-(n-i-1)*195 if i<n else 1475+(i-n-1)*195)
        y=115+abs(i-n)*59
        if n==i:
            w,h=234,680
        else:
            w,h=166,542
            x+=58
        s.round(f'!!chapter_panel_{i}',x,y,w,h,'232D31' if n==i else '151C23',
                '576761' if n==i else BORDER,.065)
        s.text(f'!!chapter_number_{i}',f'{i+1:02}',x+(19 if n==i else 75),y+31,w-34,110,56 if n==i else 39,
               SAGE if i==n else GRAY,DISPLAY,True,tracking=-1.1)

def intro(s,n,heading,swot=False):
    rail(s,n)
    s.caption(TITLES[n].upper(),105,67,650,SAGE,'Раздел')
    return title(s,heading)

def list_cards(s, rows, y=337, widths=None):
    widths=widths or [340]*len(rows)
    x=105
    for i,((head,body),w) in enumerate(zip(rows,widths)):
        box=card(s,x,y,w,245,head,body)
        s.build.add(box,100+i*135,510,'fly' if i%2==0 else 'fade',dy=.13)
        x+=w+20

def swot_scene(s,focus):
    intro(s,5,'Преимущества\nи риски')
    if focus is None:
        text(s,'Студент быстрее находит событие,\nпредлагает идею и собирает команду.\nОрганизатору проще найти участников.',104,330,545,18,GRAY,h=124)
        text(s,'Проверим на пилоте',104,501,512,17,WHITE,True,42)
        text(s,'Время поиска мероприятия,\nчисло записей и заявок в команды.',104,555,500,16,GRAY)
    for i,(letter,head,body,color) in enumerate(SWOT):
        if focus is None:
            x,y,d=684+i%2*245,315+i//2*229,196
        elif i==focus:
            x,y,d=(128,332,358) if i%2==0 else (794,332,358)
        else:
            x,y,d=(755+(i%2)*151,-192 if i<focus else 924,122)
        s.shape('!!swot_disc_'+letter,x,y,d,d,color,None,kind=MSO_SHAPE.OVAL)
        s.text('!!swot_letter_'+letter,letter,x,y+d*.228,d,d*.68,101 if d==358 else 58 if d==196 else 30,
               WHITE,DISPLAY,True,PP_ALIGN.CENTER)
        if focus is None:
            text(s,head,x-23,y+d+9,d+60,14,GRAY,True,37)
        elif i==focus:
            tx=565 if i%2==0 else 105
            a=text(s,head,tx,375,610,27,WHITE,True,62)
            b=text(s,body,tx,472,650,21,GRAY,h=183)
            s.build.add(a,45,375,'wipe')
            s.build.add(b,165,475,'fly',dy=.10)

def content(s,n):
    if n==0:
        rail(s,n)
        s.caption('КОМАНДА № 3 «СМЕШАРИКИ»',103,93,760,SAGE)
        a=s.text('Title','IThub\nSocialnet',95,213,1120,330,85,WHITE,DISPLAY,True,tracking=-3.3,spacing=.99)
        b=text(s,'Жизнь колледжа в одном месте',105,557,1030,24,GRAY,True)
        d=text(s,'Мероприятия      Идеи      Проекты',107,735,1000,15,SAGE,True,39)
        s.build.add(a,30,650,'fly',dx=-.16)
        s.build.add(b,260,480,'fade')
        s.build.add(d,440,440,'wipe')
    elif n==1:
        intro(s,n,'Команда\nи ресурсы')
        for i,(name,role) in enumerate([('Асан Шабатыров','Frontend, интерфейс'),
            ('Артём Манукян','Дизайн-менеджмент'),('Артём Куликов','Тимлид, спикер'),
            ('Насрулла Магомедов','Тестирование')]):
            y=322+i*108
            icon=s.image(f'Эмодзи / {role}',f'icons/emoji-{i}.png',109,y,61)
            who=text(s,name,194,y+4,505,21,WHITE,True,48)
            job=text(s,role,194,y+50,520,14,GRAY,h=30)
            s.build.add(s.group(name,icon,who,job),120+i*137,480,'fly',dx=-.18 if i%2==0 else .12)
        box=card(s,672,327,485,373,'Что потребуется',
                 'Figma, GitHub, сервер и база данных.\n\nСтудсовет и организаторы событий.\n\n100 студентов и 4 недели пилота.\n\nВремя команды и модератор.')
        s.build.add(box,260,630,'wipe')
    elif n==2:
        intro(s,n,'Событие уже завтра.\nА где ссылка?')
        text(s,'Вымышленный сценарий из жизни студента',107,309,1070,15,GRAY)
        for i,(head,body) in enumerate([('Чат мероприятий','«Где посмотреть дату?»'),
             ('Чат предложений','«Кому написать про клуб?»'),('Чат проектов','«Ищу дизайнера в команду»')]):
            x=105+i*249;y=391+i*116
            obj=card(s,x,y,510,139,head,body)
            s.build.add(obj,110+i*178,540,'fly',dx=(-.26,.28,.21)[i])
    elif n==3:
        intro(s,n,'Один сервис\nдля кампуса')
        list_cards(s,[('Мероприятия','Афиша, дата, место\nи форма записи.'),('Идеи','Предложить идею\nдля колледжа или\nподдержать чужую.'),('Проекты','Открытые роли\nи заявки в команды.')],377)
    elif n==4:
        intro(s,n,'Кому нужен IThub')
        list_cards(s,[('Первокурсники','Найти первое событие\nи включиться в жизнь\nколледжа.'),('Участники проектов','Показать работу\nи собрать команду.'),('Студсовет','Собрать участников\nи увидеть предложения\nстудентов.')],358)
    elif n==6:
        intro(s,n,'Колледж оплачивает\nлицензию')
        list_cards(s,[('Студенты','Бесплатный доступ\nк событиям, идеям\nи проектам.'),('IThub','Бесплатный пилот\nв одном кампусе.'),('Колледж','Лицензия после\nуспешного пилота.\nОбсуждение цены.')],343)
        text(s,'Расходы: хостинг, база данных, поддержка и модерация.',105,680,1120,17,GRAY)
    elif n==7:
        intro(s,n,'Одна точка входа\nво внеучебную жизнь')
        list_cards(s,[('Записаться','Найти событие\nв актуальной афише.'),('Предложить','Организаторы видят\nподдержку идеи.'),('Присоединиться','Выбрать открытую\nроль в проекте.')],382)
    elif n==8:
        intro(s,n,'Пять целей пилота')
        text(s,'4 недели, 100 зарегистрированных студентов',105,228,1080,17,GRAY)
        for i,(value,meaning) in enumerate([('≥ 50%','Активные за неделю'),('≤ 60 сек','Медиана поиска события'),('≥ 30','Записи на события'),('≥ 10','Опубликованные идеи'),('≥ 10','Отправленные заявки')]):
            x=104+(i%3)*359; y=330+(i//3)*228
            pad=s.round('Панель метрики',x,y,335,188,PAPER,BORDER,.10)
            v=s.text('Цель пилота',value,x+22,y+25,295,91,36,SAGE,DISPLAY,True)
            label=text(s,meaning,x+23,y+129,289,14,WHITE,True,45)
            s.build.add(s.group(meaning,pad,v,label),90+i*134,480,'zoom' if i<2 else 'fly',scale=78,dy=.13)
    elif n==9:
        intro(s,n,'Как оценим результат')
        list_cards(s,[('До пилота','20 студентов ищут\nсобытие в чатах.\nЗамеряем время.'),('4 недели пилота','По журналу действий\nсчитаем активность,\nзаписи, идеи и заявки.'),('После пилота','Те же 20 студентов\nищут событие в IThub.\nСобираем отзывы.')],329)
        a=text(s,'Успех: минимум 4 из 5 целей и ни одной критической ошибки.',105,645,1080,17,WHITE,True,51)
        text(s,'Иначе исправляем проблемы и повторяем тест.',105,702,1080,15,GRAY)
        s.build.add(a,580,480,'wipe')
    elif n==10:
        intro(s,n,'10 недель до решения\nо запуске')
        list_cards(s,[('1–2 недели','Опрос, требования\nи прототип.'),('3–5 недель','MVP: события, идеи,\nпроекты и админка.'),('6–9 недель','Пилот со 100\nстудентами. Метрики\nи отзывы.'),('10-я неделя','Исправления, выводы\nи следующий этап.')],371,[255]*4)

def main():
    font_source=Path(sys.argv[1]) if len(sys.argv)>1 else None
    if not (ASSETS/'textures/fog.jpg').exists():
        assets()
    deck=Presentation()
    deck.slide_width,deck.slide_height=u(1600),u(900)
    deck.core_properties.title='IThubSocialnet'
    if font_source:
        FONT_FAMILIES.update({DISPLAY:'Unbounded',BODY:'Manrope'})
        embed_fonts(deck,read_fonts(font_source))
    plan=[(n,None) for n in range(6)]+[(5,i) for i in range(4)]+[(n,None) for n in range(6,11)]
    for page,(n,focus) in enumerate(plan):
        s=Scene(deck,n+1,TITLES[n])
        s.image('!!fog_canvas','textures/fog.jpg',-150-(n*18),-43,1950,989)
        s.line('Линия композиции',104,810,1194,810,BORDER,.85)
        s.text('Подпись','IThubSocialnet',105,830,500,30,10,GRAY,BODY,True)
        if n==5:
            swot_scene(s,focus)
        else:
            content(s,n)
        transition(s.slide,790 if page==0 else 1170 if focus is not None else 1420,morph=page>0)
        s.build.apply(s.slide)
        s.slide.notes_slide.notes_text_frame.text='Источник содержания: IThub.pptx. Номер главы повторяется на раскрытиях SWOT.'
    # Carry the previous and upcoming title on the same lateral track as the navigation.
    for index, slide in enumerate(deck.slides):
        n = plan[index][0]
        headline = next((shape for shape in slide.shapes if shape.name=="Title"), None)
        if headline is not None:
            headline.name=f"!!headline_{n}"
    for index, slide in enumerate(deck.slides):
        here = plan[index][0]
        adjacent = set()
        for other in (index-1, index+1):
            if not 0<=other<len(plan):
                continue
            chapter = plan[other][0]
            if chapter==here or chapter in adjacent:
                continue
            adjacent.add(chapter)
            original = next(shape for shape in deck.slides[other].shapes if shape.name==f"!!headline_{chapter}")
            clone=deepcopy(original._element)
            props=clone.find(".//"+qn("p:cNvPr"))
            props.set("id",str(max(shape.shape_id for shape in slide.shapes)+1))
            offset=clone.find(".//"+qn("a:off"))
            offset.set("x",str(int(offset.get("x"))+u(1620 if other>index else -1620)))
            slide.shapes._spTree.insert_element_before(clone,"p:extLst")
    deck.save(Path(__file__).resolve().parents[1]/'IThub_Fog.pptx')

if __name__=='__main__':
    main()

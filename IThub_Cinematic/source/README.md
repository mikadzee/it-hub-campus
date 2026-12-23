# Исходники IThub_Cinematic.pptx

`build.py` собирает 11 слайдов. `motion.py` записывает переходы и нативный тайминг PresentationML. `fonts.py` встраивает шрифты. `validate.py` проверяет пакет. `prepare_art.py` хранит код подготовки подсветки и монтажа экрана в мокап.

Для воспроизведения сборки используется Python 3 и `requirements.txt`. Фотографии, итоговая графика и лицензии включены в каталог `assets`. Шрифты можно взять из предоставленного PPTX без установки.

```sh
python build.py --fonts-from /path/to/IThub_Cinematic.pptx --output ./rebuild.pptx
python validate.py ./rebuild.pptx
```

Параметр `--compatible-fonts` собирает версию с Arial Bold и Arial. Для стандартной сборки готовой графики достаточно, `real_device.py` пересобирает экран на фотографии ноутбука, а `prepare_art.py` создаёт подсветку.

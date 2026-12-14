# EW Strike

EW Strike is a modified subset of [Noto Serif CJK TC Black](https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/OTF/TraditionalChinese/NotoSerifCJKtc-Black.otf).
© 2017-2024 Adobe (http://www.adobe.com/). Both the source and this derivative use the [SIL Open Font License 1.1](OFL.txt).
Source SHA256 `3ad2c936d8757c8c4d661394592a40d29bd66351d0e6971310f19b159d380db7`.

From the game directory run `python3 tools/art/ultimate-type.py /path/to/NotoSerifCJKtc-Black.otf` with fontTools. Rebuild after changing any ultimate name. The generator selects title characters from three locales, redraws six glyphs, modifies stroke contours and renames the derivative. Used by the in-game ultimate review only.

EW Display uses the same OFL source and license as EW Strike. Rebuild the review headings and combat cues with python3 tools/art/display-type.py /path/to/NotoSerifCJKtc-Black.otf. Text body and HUD numbers retain system fonts.

EW Sprint JP is a renamed UI subset of [Noto Sans CJK JP Black](https://github.com/notofonts/noto-cjk/blob/main/Sans/OTF/Japanese/NotoSansCJKjp-Black.otf), © Adobe, licensed under the SIL Open Font License 1.1 (OFL.txt). Run python3 tools/art/ew-action-jp.py /path/to/NotoSansCJKjp-Black.otf after Japanese UI string changes. Only Japanese controls request this WOFF.

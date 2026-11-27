# PDF source

index.html is the source of sabaq-overview.pdf. To render it again on a Mac with Google Chrome, run this from this folder:

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=../sabaq-overview.pdf "file://$PWD/index.html"
```

The fonts load from Google Fonts, so render it online.

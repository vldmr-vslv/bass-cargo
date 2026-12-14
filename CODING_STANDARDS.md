# Стандарты кода bass-cargo

## Мобильная производительность

### Откладывать тяжёлую раскладку и фоновое видео на узких экранах (`< 960px`)

Зачем: удерживает мобильный PageSpeed >= 90 и LCP < 2,5 с без отказа от насыщенных анимаций на десктопе.

```css
html:not(.js-anchor-nav) :is(#services, #mission, #calculator, #contacts, .site-footer) {
  content-visibility: auto;
  contain-intrinsic-size: auto 900px;
}
```

Для фонового видео Hero, анимации цифр и пунктиров SVG используется порог `>= 960px`, на мобильных видео стартует после первого скролла или касания с учётом `navigator.connection.saveData`, а пульсация CTA строится на композитном `opacity`.

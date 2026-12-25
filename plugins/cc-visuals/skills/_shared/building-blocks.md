# Building blocks

_Last updated: 2026-12-24_

Parts to combine in a centre, not layouts. Take a part when the message needs it, change its size, place and proportions, and draw what is missing yourself. A centre that is only a stack of these blocks has no idea of its own.

What all of them have in common:

- Colors come from `var(--role-…)`, fonts from the frame. Other tones are made with `opacity`.
- Text is HTML, shapes are inline SVG. Every meaningful shape is a real element; the tool refuses anything drawn by `::before`, `::after` or text list markers.
- Type is at least 33 px, and letters keep the kit's `minDistance` from lines and edges. Give a label 16 to 24 px of air.
- An SVG path is filled with black unless it says otherwise. Every line needs `fill="none"`.
- `aria-hidden="true"` on shapes, because the page's `alt` describes the drawing.
- A `<style>` in a centre applies to this centre only.
- Icon names and all words and numbers below are examples. Icons come from the kit's folder.
- In languages written from right to left, build rows with flex or grid so that they turn around by themselves, and mirror a connector with `style="scale:-1 1"`.
- Lines that belong together are drawn in one SVG that spans the whole centre (`position:absolute;inset:0`). Separate pieces rarely meet exactly.

## Node with icon

Fits when a person, thing or station takes part in the drawing and is named more than once or is where paths start or end. The label is required: an icon alone is read differently by different people.

```html
<div
  style="display:flex;align-items:center;gap:32px;height:160px;color:var(--role-text)"
>
  <div style="position:relative;width:160px;height:160px;flex:none">
    <svg width="160" height="160" aria-hidden="true">
      <circle cx="80" cy="80" r="76" fill="var(--role-accent)" />
    </svg>
    <i
      data-icon="check"
      style="position:absolute;left:40px;top:40px;width:80px;height:80px;color:var(--role-on-accent)"
    ></i>
  </div>
  <p style="margin:0;font-size:44px;line-height:52px;font-weight:700">
    Harbour master
  </p>
</div>
```

## Straight connector

Fits when one thing leads to the next. Decide what the arrow means (then, causes, sends) and use one meaning per drawing. Without a direction, leave out the head.

```html
<svg width="360" height="56" aria-hidden="true">
  <path d="M0 28H316" fill="none" stroke="var(--role-line)" stroke-width="8" />
  <path d="M312 0L360 28L312 56Z" fill="var(--role-line)" />
</svg>
```

## Right-angled connector

Fits when a path branches off or two nodes do not lie on one line. Prefer it to diagonals, and let connectors never cross a label.

```html
<svg width="320" height="220" aria-hidden="true">
  <path
    d="M28 0V152Q28 188 64 188H276"
    fill="none"
    stroke="var(--role-line)"
    stroke-width="8"
  />
  <path d="M272 160L320 188L272 216Z" fill="var(--role-line)" />
</svg>
```

## Gate on a path

Fits when something passes only under a condition. The condition is the label. If everything passes anyway, there is no gate.

```html
<div style="position:relative;width:640px;height:264px">
  <svg width="640" height="264" aria-hidden="true">
    <path
      d="M0 170H596"
      fill="none"
      stroke="var(--role-line)"
      stroke-width="8"
    />
    <path d="M592 142L640 170L592 198Z" fill="var(--role-line)" />
    <path
      d="M320 80V146M320 194V260"
      fill="none"
      stroke="var(--role-accent)"
      stroke-width="20"
    />
  </svg>
  <p
    style="position:absolute;margin:0;left:0;top:8px;width:640px;text-align:center;font-size:38px;line-height:48px;font-weight:700;color:var(--role-text)"
  >
    Only after a check
  </p>
</div>
```

## Stop bar

Fits when a path ends for good. Say what happens there; a bar without words looks like a mistake.

```html
<div style="position:relative;width:800px;height:140px">
  <svg width="640" height="140" aria-hidden="true">
    <path
      d="M0 70H260"
      fill="none"
      stroke="var(--role-line)"
      stroke-width="8"
    />
    <path
      d="M270 10V130"
      fill="none"
      stroke="var(--role-accent)"
      stroke-width="20"
    />
  </svg>
  <p
    style="position:absolute;margin:0;left:308px;top:46px;font-size:38px;line-height:48px;font-weight:700;color:var(--role-text)"
  >
    Stays in the harbour
  </p>
</div>
```

## Large number with unit and reference

Fits when one number is the message. Unit and reference are part of the block: without something to compare it with, a number says nothing. Write it with the number marks of the post's language.

```html
<div style="width:800px;color:var(--role-text)">
  <p style="margin:0;font-size:240px;line-height:240px;font-weight:700">
    38 <span style="font-size:64px">minutes</span>
  </p>
  <p
    style="margin:16px 0 0;font-size:40px;line-height:50px;color:var(--role-muted)"
  >
    for one boat, down from 60
  </p>
</div>
```

## Bar pair from zero

Fits when two amounts of the same kind are compared. Both bars start at the same line, which is zero, and their lengths have exactly the ratio of the values: here 10 px per minute. The accent goes to the bar the message is about.

```html
<div
  style="position:relative;width:800px;height:330px;font-size:38px;line-height:48px;color:var(--role-text)"
>
  <svg width="800" height="330" aria-hidden="true">
    <rect x="4" y="66" width="600" height="80" fill="var(--role-line)" />
    <rect x="4" y="242" width="380" height="80" fill="var(--role-accent)" />
    <path
      d="M4 58V330"
      fill="none"
      stroke="var(--role-text)"
      stroke-width="4"
    />
  </svg>
  <p style="position:absolute;margin:0;left:28px;top:0">Before</p>
  <p style="position:absolute;margin:0;left:28px;top:176px">Now</p>
  <p style="position:absolute;margin:0;left:628px;top:82px;font-weight:700">
    60 min
  </p>
  <p style="position:absolute;margin:0;left:408px;top:258px;font-weight:700">
    38 min
  </p>
</div>
```

## Two-sided comparison

Fits when two things differ in the same respects. Both sides answer the same questions in the same order; a side with more rows wins by its size alone. The bar on top marks the side the title speaks about.

```html
<div
  style="display:grid;grid-template-columns:1fr 1fr;column-gap:72px;width:800px;font-size:38px;line-height:48px;color:var(--role-text)"
>
  <div data-item>
    <svg width="364" height="16" style="display:block" aria-hidden="true">
      <path
        d="M0 8H364"
        fill="none"
        stroke="var(--role-line)"
        stroke-width="4"
      />
    </svg>
    <p
      style="margin:24px 0 20px;font-size:46px;line-height:56px;font-weight:700"
    >
      On call
    </p>
    <p style="margin:0 0 20px">Starts at once</p>
    <p style="margin:0">Price changes daily</p>
  </div>
  <div data-item>
    <svg width="364" height="16" style="display:block" aria-hidden="true">
      <path
        d="M0 8H364"
        fill="none"
        stroke="var(--role-accent)"
        stroke-width="16"
      />
    </svg>
    <p
      style="margin:24px 0 20px;font-size:46px;line-height:56px;font-weight:700"
    >
      Booked
    </p>
    <p style="margin:0 0 20px">Starts next week</p>
    <p style="margin:0">Price is fixed</p>
  </div>
</div>
```

# VanillaDateTimePicker Documentation

A dependency-free date, time and date-time picker that attaches to a plain text input. Reference for `VanillaDateTimePicker.js`.

## 1. Overview

`VanillaDateTimePicker` turns an `<input>` into a read-only field that opens a popup picker when clicked. The popup contains a calendar (days, months and years views), hour/minute dropdowns, and Today / Clear / Apply buttons.

- **Dependencies:** none. Plain JavaScript (ES2015+ classes, template literals).
- **Packaging:** a single IIFE that exposes `window.VanillaDateTimePicker`. There is no ES module or CommonJS export, so load it with a `<script>` tag.
- **Styles:** injected automatically into `<head>` as `<style id="vanilla-dtp-style">` the first time a picker is created. No CSS file is needed.
- **Modes:** `date`, `time` or `datetime`.
- **Time formats:** 24-hour or 12-hour (with an AM/PM dropdown).
- **Locale:** month names and weekday labels are English only.

## 2. Quick start

```html
<input id="start" placeholder="Select date and time">

<script src="VanillaDateTimePicker.js"></script>
<script>
  const picker = new VanillaDateTimePicker("#start", {
    type: "datetime",
    timeFormat: "12h",
    minuteStep: 5,
    firstDayOfWeek: 1,
    onChange: (value, date) => console.log(value, date)
  });
</script>
```

The script must run after the target input exists in the DOM (place it at the end of `<body>` or wait for `DOMContentLoaded`).

## 3. Constructor

```js
new VanillaDateTimePicker(selector, options = {})
```

| Parameter | Type | Description |
| --- | --- | --- |
| `selector` | `string` or `HTMLElement` | A CSS selector (resolved with `document.querySelector`) or the input element itself. |
| `options` | `object` | Optional settings, see section 4. Merged over the defaults with `Object.assign`. |

The constructor:

1. Resolves the input and throws if it is not found.
2. Merges and validates options (`type`, `timeFormat`).
3. Chooses a default `format` if none was given.
4. Parses the input's existing value (falling back to the current date and time).
5. Calls `init()`, which injects styles, wraps the input, builds the popup and attaches event listeners.

To attach pickers to several inputs, create one instance per input.

## 4. Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `"date"` \| `"time"` \| `"datetime"` | `"datetime"` | Which parts the picker edits. `date` hides the time dropdowns; `time` hides the calendar and the Today button. |
| `timeFormat` | `"12h"` \| `"24h"` | `"24h"` | Hour dropdown range (1–12 with AM/PM, or 0–23). Also affects the default `format`. |
| `format` | `string` \| `null` | `null` (auto) | Output format for the input's displayed value. See section 5. |
| `minuteStep` | `number` | `1` | Interval between minute options (for example `5` gives 00, 05, 10…). Values below 1 or non-numeric values fall back to 1. |
| `firstDayOfWeek` | `number` (0–6) | `0` | First column of the calendar. `0` = Sunday, `1` = Monday, and so on. Not validated. |
| `minDate` | `Date` \| `string` \| `number` \| `null` | `null` | Earliest selectable day. Anything `new Date()` accepts. Compared by calendar day (time ignored). |
| `maxDate` | `Date` \| `string` \| `number` \| `null` | `null` | Latest selectable day. Same rules as `minDate`. |
| `onChange` | `function` \| `null` | `null` | Callback invoked whenever the value changes. See section 7. |

### Default `format` by type

| `type` | `timeFormat` | Default format | Example output |
| --- | --- | --- | --- |
| `date` | any | `DD/MM/YYYY` | `25/12/2026` |
| `time` | `24h` | `HH:mm` | `14:30` |
| `time` | `12h` | `hh:mm A` | `02:30 PM` |
| `datetime` | `24h` | `DD/MM/YYYY HH:mm` | `25/12/2026 14:30` |
| `datetime` | `12h` | `DD/MM/YYYY hh:mm A` | `25/12/2026 02:30 PM` |

## 5. Format tokens

The `format` string is processed by a single regular expression replace, so only the tokens below are recognised. Tokens are **case-sensitive**, and any other text is copied through unchanged.

| Token | Meaning | Example |
| --- | --- | --- |
| `YYYY` | 4-digit year | `2026` |
| `MM` | Month, zero-padded (01–12) | `12` |
| `DD` | Day of month, zero-padded | `05` |
| `HH` | Hour, 24-hour, zero-padded | `14` |
| `hh` | Hour, 12-hour, zero-padded | `02` |
| `mm` | Minutes, zero-padded | `30` |
| `A` | `AM` or `PM` | `PM` |

Not supported: seconds, month names, weekday names, non-padded variants (`D`, `M`, `H`).

Because `A` is a token, avoid a literal capital A in a custom format, since it will be replaced with AM/PM.

**The format is output-only.** It is never used to parse text, so it does not control how an existing input value is read (see section 8).

## 6. Public API

| Member | Signature | Description |
| --- | --- | --- |
| `setDate` | `setDate(value)` | Sets the selected date/time programmatically. Accepts a `Date` or any value `new Date()` can parse. Updates the input, moves the calendar to that month, re-renders, and fires the change event and `onChange`. Throws `Error("Invalid date")` if the value cannot be parsed. |
| `getDate` | `getDate()` | Returns a **copy** of the selected `Date`, or `null` if the input is empty (for example after Clear). |
| `open` | `open()` | Shows the popup and resets the view to the days grid. Called automatically when the input is clicked. |
| `close` | `close()` | Hides the popup. |
| `destroy` | `destroy()` | Moves the input back out of the wrapper and removes the wrapper element. See limitations in section 12. |

```js
picker.setDate("2026-12-25T14:30");
const d = picker.getDate();   // Date or null
picker.open();
picker.close();
picker.destroy();
```

## 7. Events and callbacks

Whenever the value changes the picker does two things, in this order:

1. Dispatches a native `change` event on the input (`bubbles: true`).
2. Calls `options.onChange(value, date)` if it is a function.

| Argument | Type | Description |
| --- | --- | --- |
| `value` | `string` | The text now in the input, in the configured `format`. An empty string when cleared. |
| `date` | `Date` | A copy of the internal date. |

Both the native event and the callback are fired from these actions:

- Clicking a day in the calendar (immediately, before Apply).
- Changing the hour, minute or AM/PM dropdown (immediately).
- Pressing **Today**, **Apply** or **Clear**.
- Calling `setDate()`.

Because changes fire as the user interacts, listeners can react in real time. Apply mainly closes the popup (and re-reads the time dropdowns).

```js
input.addEventListener("change", () => {
  console.log("Value:", input.value);
  console.log("Date:", picker.getDate());
});
```

## 8. Initial value and parsing

On construction the picker reads `input.value` and passes it to `new Date(value)`:

- If the result is a valid date, it becomes the selected date and the input is rewritten in the configured `format`.
- If the input is empty, the selected date is "now" but the input is left blank until the user picks something.
- If the value is **not parseable**, the picker falls back to the current date and time, and (since the input was non-empty) overwrites the input with that fallback.

### Practical consequences

- The default output format `DD/MM/YYYY` is **not parseable** by `new Date()`. If you re-initialise a picker on an input already containing `25/12/2026`, it will be treated as invalid and replaced with today. Pre-fill inputs with an ISO-style value instead.
- Time-only strings such as `14:30` are not parseable by `new Date()` either.
- Prefer local ISO strings with a `T` separator, for example `2026-12-25T14:30`. These are interpreted in the local time zone.
- Date-only ISO strings such as `2026-12-25` are interpreted as **UTC midnight** by JavaScript, so in time zones behind UTC the local date can appear one day earlier. This also applies to `minDate`, `maxDate` and `setDate()`. Use `2026-12-25T00:00` or a `Date` object to avoid it.

## 9. User interface behaviour

### Views

| Mode | Shown when | Contents |
| --- | --- | --- |
| Days | Default (and every time the popup opens) | 7-column calendar for the viewed month. Only the rows needed for the month are rendered. Days from adjacent months are blank spacers. |
| Months | User clicks the month name | 3-column grid of month abbreviations. Selecting one returns to Days. |
| Years | User clicks the year | 3-column grid of 12 years per page. The arrows move 12 years at a time. Selecting a year goes to Months. |

In `time` mode no header or calendar is rendered, only the time dropdowns and the footer.

### Controls

| Control | Behaviour |
| --- | --- |
| ◀ / ▶ | Previous or next month (or previous or next 12 years in the Years view). Navigating does not change the selected date. |
| Day button | Sets year, month and day of the selected date, writes the input and fires the change event. The popup stays open. Today is outlined; the selected day is highlighted; days outside `minDate`/`maxDate` are disabled. |
| Hour / minute dropdowns | Update the selected time immediately. Minute options follow `minuteStep`, and the currently selected minute is always included even if it is off-step. |
| AM/PM dropdown | 12-hour mode only. Switches the selected hour between AM and PM. |
| Today | Sets the selected date to the current date and time and returns to the Days view. Hidden in `time` mode. |
| Clear | Empties the input, closes the popup and fires the change event with an empty value. |
| Apply | Re-reads the time dropdowns, validates them, sets seconds and milliseconds to 0, updates the input and closes the popup. |
| Outside click | A `mousedown` anywhere outside the picker's wrapper closes the popup. |

The input itself is set to `readOnly` and `autocomplete="off"`, so users cannot type into it.

## 10. Styling

All styles are injected once with fixed class names. To customise, override them in your own stylesheet with equal or higher specificity (or load your CSS after the script has run).

| Class | Element |
| --- | --- |
| `.dtp-container` | Wrapper `div` created around the input (`inline-block`, 280px wide, `position: relative`). |
| `.dtp-input` | Added to your input (full width, 44px minimum height). |
| `.dtp-popup` | The popup panel (`position: absolute`, `top: 45px`, `z-index: 99999`). |
| `.dtp-header` | Row with the arrows and the month/year buttons. |
| `.dtp-arrow` | Previous/next buttons. |
| `.dtp-title` | Container for the month and year buttons. |
| `.dtp-calendar` | 7-column grid for weekday labels and days. |
| `.dtp-month-grid`, `.dtp-year-grid` | 3-column grids for the Months and Years views. |
| `.dtp-empty` | Blank spacer cell for days outside the viewed month. |
| `.dtp-time` | Row holding the time dropdowns. |
| `.dtp-footer` | Row with Today / Clear / Apply. |

State classes on day, month and year buttons: `.selected` (blue background), `.today` (blue outline, days only), `.muted` (defined in CSS but not applied by the current code). Disabled days use the `:disabled` pseudo-class (30% opacity). The Apply button has the class `.apply`.

### Generated DOM

```html
<div class="dtp-container">
  <input class="dtp-input" readonly autocomplete="off">
  <div class="dtp-popup" hidden>
    <div class="dtp-header">…</div>
    <div class="dtp-calendar">…</div>   <!-- or month/year grid -->
    <div class="dtp-time">…</div>       <!-- not in date mode -->
    <div class="dtp-footer">…</div>
  </div>
</div>
```

The popup's contents are rebuilt with `innerHTML` on every `render()`. Do not attach your own listeners to elements inside the popup.

## 11. Internal structure

These members are implementation details and may change; they are listed to help with maintenance.

### Instance properties

| Property | Description |
| --- | --- |
| `input` | The target input element. |
| `options` | The merged options object. |
| `months`, `days` | English month names and two-letter weekday labels. |
| `date` | The working `Date` (selected date and time). |
| `view` | A `Date` set to the first of the month currently displayed. |
| `mode` | `"days"`, `"months"` or `"years"`. |
| `yearStart` | First year of the 12-year page in the Years view. |
| `container`, `popup` | The wrapper and popup elements. |

### Internal methods

| Method | Purpose |
| --- | --- |
| `pad(n)` | Zero-pads a number to 2 digits. |
| `parse(value)` | Converts a value to a `Date`, or `null` if empty/invalid. |
| `formatDate(d)` | Formats a `Date` using `options.format`. |
| `init()` | Injects styles, builds the wrapper and popup, attaches listeners, renders. |
| `updateInput()` | Writes the formatted date to the input and calls `fireChange()`. |
| `fireChange()` | Dispatches the native `change` event and calls `onChange`. |
| `changeMonth(n)` | Shifts the viewed month by `n`. |
| `handleClick(e)` | Single delegated click handler for all popup buttons, switching on `data-action` (`prev`, `next`, `prev-years`, `next-years`, `month`, `year`, `select-month`, `select-year`, `select-date`, `today`, `clear`, `apply`). |
| `updateTime(el)` | Handles changes on the hour, minute and AM/PM dropdowns (identified by `data-part`). |
| `isDisabled(d)` | Returns `true` if a day is outside `minDate`/`maxDate`. |
| `renderTime()` | Builds the time dropdown markup. |
| `render()` | Rebuilds the popup HTML for the current mode. |
| `apply()` | Validates and commits the time, then closes the popup. |

### Helper (module-private)

`addStyles()` appends the stylesheet once; it checks for an existing element with id `vanilla-dtp-style`, so multiple pickers share one style tag.

## 12. Errors

| Thrown from | Message | Cause |
| --- | --- | --- |
| Constructor | `Input not found` | The selector matched nothing, or a falsy value was passed. |
| Constructor | `type must be date, time or datetime` | Invalid `type` option. |
| Constructor | `timeFormat must be 12h or 24h` | Invalid `timeFormat` option. |
| `setDate()` | `Invalid date` | The value could not be parsed into a valid date. |

## 13. Known limitations and gotchas

These come from reading the source and are worth knowing before relying on the component.

### Behaviour that may be unintended

1. **Hour `00` cannot be chosen in 24-hour mode.** In `updateTime`, the check `value < 1 || value > 12 && timeFormat === "12h"` applies the lower bound of 1 to both modes. Selecting `00` in the hour dropdown is rejected and the popup re-renders with the previous hour. Fix: scope the lower bound check to 12-hour mode only.
2. **`minDate`/`maxDate` only disable day buttons.** The Today button, `setDate()` and the Months/Years views do not check them, so out-of-range dates can still be set programmatically or via Today.
3. **Clear passes a stale date to `onChange`.** After Clear the input is empty and `getDate()` returns `null`, but `onChange` is called with `""` and a copy of the previous date rather than `null`.
4. **Month/year selection can roll the day over.** `select-month` and `select-year` use `setMonth`/`setFullYear` on the selected date. For example, with 31 January selected, choosing February produces 3 March (and 29 February moves to 1 March in a non-leap year).
5. **Date-only values carry a time of day.** In `date` mode (and `time` mode) the internal `Date` still has a time/date component taken from "now" or the parsed value. `getDate()` returns that full `Date`, not midnight, so normalise it if you only need the date part.
6. **`apply()` ignores the minute step.** It reads the dropdown value as is, which is fine because options are generated from the step, but an off-step minute (from `setDate` or Today) stays in the list and is kept.
7. **Invalid-time `alert()` is effectively unreachable.** The dropdowns only offer valid values, so `apply()`'s "Please enter a valid time." alert should not appear in normal use.

### Integration notes

- **`required` is not enforced.** The input is `readonly`, and browsers skip constraint validation for read-only inputs, so validate emptiness yourself (for example in JavaScript or on the server).
- **Backend-friendly output.** The default `DD/MM/YYYY` display is ambiguous for servers and databases. Use `format: "YYYY-MM-DD"` or `"YYYY-MM-DD HH:mm"` when the input value is submitted directly, or read `getDate()` and serialise it yourself.
- **Popup placement.** The popup is positioned at a fixed `top: 45px` below the wrapper and never flips above the input near the bottom of the viewport. It can be clipped by ancestors with `overflow: hidden` (modals, scrolling table cells, etc.).
- **Wrapper width.** `.dtp-container` is `inline-block` at 280px. Override the width in CSS if your layout needs a different size.
- **Accessibility.** The time dropdowns carry `aria-label`s and spacer cells are `aria-hidden`, but the popup has no dialog or grid roles and no keyboard navigation. Day buttons are focusable and activate with Enter/Space.
- **Localisation.** Month and weekday names are hard-coded English arrays (`months`, `days`) on the instance.

### Lifecycle

- **`destroy()` is incomplete.** It restores the input's position and removes the wrapper, but it does not remove the `mousedown` listener that each instance adds to `document` (a small memory leak per instance), does not remove the `click` listener on the input, does not remove the `dtp-input` class or `readOnly`, and does not remove the shared stylesheet.
- Creating a second picker on the same input will wrap it again and stack listeners. Call `destroy()` first, and prefer one instance per input.

## 14. Examples

### Date only, backend-friendly format

```js
const birthday = new VanillaDateTimePicker("#birthday", {
  type: "date",
  format: "YYYY-MM-DD",
  maxDate: new Date()
});
```

### Time only, 12-hour clock, 15-minute steps

```js
new VanillaDateTimePicker("#reminder", {
  type: "time",
  timeFormat: "12h",
  minuteStep: 15
});
```

### Date and time with Monday start and range limits

```js
new VanillaDateTimePicker("#booking", {
  type: "datetime",
  timeFormat: "24h",
  firstDayOfWeek: 1,
  minDate: "2026-12-01T00:00",
  maxDate: "2027-03-31T00:00",
  format: "YYYY-MM-DD HH:mm"
});
```

### Pre-filled input

```html
<input id="start" value="2026-12-25T14:30">
<script>
  new VanillaDateTimePicker("#start", { format: "YYYY-MM-DD HH:mm" });
  // The input now displays 2026-12-25 14:30
</script>
```

### Programmatic control and cleanup

```js
const picker = new VanillaDateTimePicker("#start");

picker.setDate(new Date(2027, 0, 15, 9, 0));  // fires change + onChange
console.log(picker.getDate());                  // Date copy, or null if cleared

picker.open();
picker.close();
picker.destroy();                               // restores the plain input
```

### Reacting to changes

```js
const picker = new VanillaDateTimePicker("#start", {
  onChange(value, date) {
    if (!value) return console.log("Cleared");
    console.log("Selected:", value, date.toISOString());
  }
});
```

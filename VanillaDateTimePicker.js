
(function (window, document) {
"use strict";

const STYLE_ID = "vanilla-dtp-style";

function addStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const css = `
    .dtp-container {
        position:relative;
        display:inline-block;
        width:280px;
        font-family:Arial,sans-serif;
    }
    .dtp-input {
        width:100%;
        min-height:44px;
        padding:11px 12px;
        font-size:16px;
        border:1px solid #ced4da;
        border-radius:5px;
        box-sizing:border-box;
        cursor:pointer;
        touch-action:manipulation;
    }
    .dtp-popup {
        position:absolute;
        top:45px;
        left:0;
        width:min(320px, calc(100vw - 24px));
        padding:14px;
        background:white;
        border:1px solid #ddd;
        border-radius:8px;
        box-shadow:0 5px 15px #0002;
        z-index:99999;
        box-sizing:border-box;
    }
    .dtp-popup[hidden]{display:none}
    .dtp-header {
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:12px;
    }
    .dtp-header button,.dtp-footer button {
        border:0;
        padding:8px 11px;
        border-radius:5px;
        cursor:pointer;
        background:#f1f3f5;
        color:#212529;
    }
    .dtp-arrow {
        font-size:20px;
        font-weight:bold;
        min-width:34px;
    }
    .dtp-title {
        display:flex;
        gap:5px;
    }
    .dtp-title button {
        font-weight:bold;
        font-size:14px;
    }
    .dtp-calendar {
        display:grid;
        grid-template-columns:repeat(7,1fr);
        gap:3px;
    }
    .dtp-calendar div {
        text-align:center;
        padding:9px 0;
        font-size:13px;
        color:#777;
        font-weight:bold;
    }
    .dtp-calendar button,
    .dtp-month-grid button,
    .dtp-year-grid button {
        border:0;
        background:white;
        min-height:42px;
        padding:9px 3px;
        border-radius:7px;
        cursor:pointer;
        touch-action:manipulation;
        -webkit-tap-highlight-color:transparent;
    }
    .dtp-calendar button:hover,
    .dtp-month-grid button:hover,
    .dtp-year-grid button:hover {
        background:#e9ecef;
    }
    .dtp-calendar button.selected,
    .dtp-month-grid button.selected,
    .dtp-year-grid button.selected {
        background:#0d6efd;
        color:white;
    }
    .dtp-calendar button.today {
        border:1px solid #0d6efd;
    }
    .dtp-calendar button.muted {color:#aaa}
    .dtp-calendar button:disabled {opacity:.3}
    .dtp-month-grid,.dtp-year-grid {
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:7px;
    }
    .dtp-time {
        display:flex;
        align-items:center;
        justify-content:center;
        gap:6px;
        margin-top:12px;
        padding-top:12px;
        border-top:1px solid #ddd;
    }
    .dtp-time input,.dtp-time select {
        min-width:76px;
        min-height:44px;
        padding:9px 7px;
        font-size:16px;
        border:1px solid #ccc;
        border-radius:5px;
        background:white;
        touch-action:manipulation;
    }
    .dtp-empty {
        min-height:42px;
        padding:0 !important;
    }
    .dtp-footer {
        display:flex;
        justify-content:space-between;
        margin-top:12px;
    }
    .dtp-footer .apply {
        background:#0d6efd;
        color:white;
    }
    `;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
}

class VanillaDateTimePicker {

    constructor(selector, options = {}) {

        this.input = typeof selector === "string"
            ? document.querySelector(selector)
            : selector;

        if (!this.input) throw new Error("Input not found");

        this.options = Object.assign({
            type: "datetime",
            timeFormat: "24h",
            format: null,
            minuteStep: 1,
            firstDayOfWeek: 0,
            minDate: null,
            maxDate: null,
            onChange: null
        }, options);

        if (!["date","time","datetime"].includes(this.options.type)) {
            throw new Error("type must be date, time or datetime");
        }

        if (!["12h","24h"].includes(this.options.timeFormat)) {
            throw new Error("timeFormat must be 12h or 24h");
        }

        if (!this.options.format) {
            this.options.format =
                this.options.type === "date" ? "DD/MM/YYYY" :
                this.options.type === "time"
                    ? (this.options.timeFormat === "12h" ? "hh:mm A" : "HH:mm")
                    : (this.options.timeFormat === "12h"
                        ? "DD/MM/YYYY hh:mm A"
                        : "DD/MM/YYYY HH:mm");
        }

        this.months = [
            "January","February","March","April",
            "May","June","July","August",
            "September","October","November","December"
        ];

        this.days = ["Su","Mo","Tu","We","Th","Fr","Sa"];

        this.date = this.parse(this.input.value) || new Date();

        this.view = new Date(
            this.date.getFullYear(),
            this.date.getMonth(),1
        );

        this.mode = "days";
        this.yearStart = Math.floor(this.date.getFullYear()/12)*12;

        this.init();
    }

    pad(n) {
        return String(n).padStart(2,"0");
    }

    parse(value) {
        if (!value) return null;
        const d = value instanceof Date ? new Date(value) : new Date(value);
        return isNaN(d.getTime()) ? null : d;
    }

    formatDate(d) {
        const hour = d.getHours();
        const values = {
            YYYY: d.getFullYear(),
            MM: this.pad(d.getMonth()+1),
            DD: this.pad(d.getDate()),
            HH: this.pad(hour),
            hh: this.pad(hour % 12 || 12),
            mm: this.pad(d.getMinutes()),
            A: hour >= 12 ? "PM" : "AM"
        };

        return this.options.format.replace(
            /YYYY|MM|DD|HH|hh|mm|A/g,
            token => values[token]
        );
    }

    init() {
        addStyles();

        this.container = document.createElement("div");
        this.container.className = "dtp-container";

        this.input.parentNode.insertBefore(
            this.container,this.input
        );

        this.container.appendChild(this.input);

        this.input.classList.add("dtp-input");
        this.input.readOnly = true;
        this.input.autocomplete = "off";

        this.popup = document.createElement("div");
        this.popup.className = "dtp-popup";
        this.popup.hidden = true;

        this.container.appendChild(this.popup);

        this.input.addEventListener("click",()=>this.open());

        this.popup.addEventListener("click",e=>this.handleClick(e));

        this.popup.addEventListener("change",e=>{
            if(e.target.dataset.part) {
                this.updateTime(e.target);
            }
        });

        document.addEventListener("mousedown",e=>{
            if(!this.container.contains(e.target)) this.close();
        });

        if(this.input.value) {
            this.input.value = this.formatDate(this.date);
        }

        this.render();
    }

    open() {
        this.popup.hidden = false;
        this.mode = "days";
        this.render();
    }

    close() {
        this.popup.hidden = true;
    }

    updateInput() {
        this.input.value = this.formatDate(this.date);
        this.fireChange();
    }

    fireChange() {
        this.input.dispatchEvent(
            new Event("change",{bubbles:true})
        );

        if(typeof this.options.onChange === "function") {
            this.options.onChange(
                this.input.value,
                new Date(this.date)
            );
        }
    }

    changeMonth(n) {
        this.view.setMonth(this.view.getMonth()+n);
        this.render();
    }

    handleClick(e) {
        const b = e.target.closest("button");
        if(!b) return;

        const a = b.dataset.action;

        if(a==="prev") this.changeMonth(-1);
        if(a==="next") this.changeMonth(1);

        if(a==="prev-years") {
            this.yearStart-=12;
            this.render();
        }

        if(a==="next-years") {
            this.yearStart+=12;
            this.render();
        }

        if(a==="month") {
            this.mode="months";
            this.render();
        }

        if(a==="year") {
            this.mode="years";
            this.render();
        }

        if(a==="select-month") {
            this.date.setMonth(Number(b.dataset.month));
            this.view=new Date(
                this.date.getFullYear(),
                this.date.getMonth(),1
            );
            this.mode="days";
            this.render();
        }

        if(a==="select-year") {
            this.date.setFullYear(Number(b.dataset.year));
            this.view=new Date(
                this.date.getFullYear(),
                this.date.getMonth(),1
            );
            this.mode="months";
            this.render();
        }

        if(a==="select-date") {
            const [y,m,d]=b.dataset.date.split("-").map(Number);
            this.date.setFullYear(y,m,d);

            // Date automatically goes into textbox
            this.updateInput();

            this.render();
        }

        if(a==="today") {
            this.date=new Date();
            this.view=new Date(
                this.date.getFullYear(),
                this.date.getMonth(),1
            );
            this.mode="days";
            this.updateInput();
            this.render();
        }

        if(a==="clear") {
            this.input.value="";
            this.close();
            this.fireChange();
        }

        if(a==="apply") {
            this.apply();
        }
    }

    updateTime(el) {
        const value = Number(el.value);

        if(el.dataset.part==="hour") {
            if(value < 1 || value > 12 && this.options.timeFormat==="12h") {
                this.render();
                return;
            }

            if(this.options.timeFormat==="12h") {
                const ampm = this.popup.querySelector('[data-part="ampm"]').value;
                this.date.setHours(
                    (value % 12) + (ampm==="PM" ? 12 : 0)
                );
            } else {
                if(value < 0 || value > 23) {
                    this.render();
                    return;
                }
                this.date.setHours(value);
            }
        }

        if(el.dataset.part==="minute") {
            if(value < 0 || value > 59) {
                this.render();
                return;
            }
            this.date.setMinutes(value);
        }

        if(el.dataset.part==="ampm") {
            const hour = this.date.getHours()%12;
            this.date.setHours(hour + (value==="PM" ? 12 : 0));
        }

        this.updateInput();
    }

    isDisabled(d) {
        const day = new Date(d.getFullYear(),d.getMonth(),d.getDate());

        if(this.options.minDate) {
            const min = new Date(this.options.minDate);
            min.setHours(0,0,0,0);
            if(day<min) return true;
        }

        if(this.options.maxDate) {
            const max = new Date(this.options.maxDate);
            max.setHours(0,0,0,0);
            if(day>max) return true;
        }

        return false;
    }

    renderTime() {
        if(this.options.type==="date") return "";

        const hour = this.date.getHours();
        const displayHour = this.options.timeFormat==="12h"
            ? hour%12 || 12
            : hour;
        const hourMin = this.options.timeFormat==="12h" ? 1 : 0;
        const hourMax = this.options.timeFormat==="12h" ? 12 : 23;

        let hourOptions = "";
        for(let h=hourMin; h<=hourMax; h++) {
            hourOptions += `<option value="${h}" ${h===displayHour?"selected":""}>${this.pad(h)}</option>`;
        }

        // Dropdown selection avoids the long-press required by mobile number spinners.
        let minuteOptions = "";
        const minuteStep = Math.max(1, Number(this.options.minuteStep) || 1);
        const minuteValues = new Set();
        for(let m=0; m<60; m+=minuteStep) minuteValues.add(m);
        minuteValues.add(this.date.getMinutes());
        [...minuteValues].sort((a,b)=>a-b).forEach(m => {
            minuteOptions += `<option value="${m}" ${m===this.date.getMinutes()?"selected":""}>${this.pad(m)}</option>`;
        });

        return `
        <div class="dtp-time">
            <select data-part="hour" aria-label="Hour">${hourOptions}</select>
            <span>:</span>
            <select data-part="minute" aria-label="Minute">${minuteOptions}</select>
            ${this.options.timeFormat==="12h" ? `
                <select data-part="ampm" aria-label="AM or PM">
                    <option value="AM" ${hour<12?"selected":""}>AM</option>
                    <option value="PM" ${hour>=12?"selected":""}>PM</option>
                </select>
            ` : ""}
        </div>`;
    }

    render() {
        const year=this.view.getFullYear();
        const month=this.view.getMonth();

        let html="";

        // Calendar header (not needed in time-only mode)
        if(this.options.type!=="time") {
            html=`
            <div class="dtp-header">
                <button type="button" class="dtp-arrow"
                    data-action="${this.mode==="years"?"prev-years":"prev"}">
                    &#9664;
                </button>

                <div class="dtp-title">
                    <button type="button" data-action="month">
                        ${this.months[month]}
                    </button>
                    <button type="button" data-action="year">
                        ${year}
                    </button>
                </div>

                <button type="button" class="dtp-arrow"
                    data-action="${this.mode==="years"?"next-years":"next"}">
                    &#9654;
                </button>
            </div>`;
        }

        if(this.options.type==="time") {
            html="";
        }
        else if(this.mode==="years") {
            html+='<div class="dtp-year-grid">';

            for(let i=this.yearStart;i<this.yearStart+12;i++) {
                html+=`
                <button type="button"
                    data-action="select-year"
                    data-year="${i}"
                    class="${i===year?"selected":""}">
                    ${i}
                </button>`;
            }

            html+="</div>";
        }
        else if(this.mode==="months") {
            html+='<div class="dtp-month-grid">';

            this.months.forEach((name,i)=>{
                html+=`
                <button type="button"
                    data-action="select-month"
                    data-month="${i}"
                    class="${i===month?"selected":""}">
                    ${name.substring(0,3)}
                </button>`;
            });

            html+="</div>";
        }
        else {
            html+='<div class="dtp-calendar">';

            for(let i=0;i<7;i++) {
                html+=`<div>${this.days[
                    (i+this.options.firstDayOfWeek)%7
                ]}</div>`;
            }

            const first=new Date(year,month,1);
            const offset=(
                first.getDay()-this.options.firstDayOfWeek+7
            )%7;

            const start=new Date(year,month,1-offset);

            // Render only the calendar rows required for this month.
            // This avoids an unnecessary blank sixth row when the month
            // fits into five weeks (or fewer).
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;

            for(let i=0;i<totalCells;i++) {
                const d=new Date(start);
                d.setDate(start.getDate()+i);

                // Preserve calendar alignment while hiding previous/next month dates.
                if(d.getMonth()!==month) {
                    html += '<div class="dtp-empty" aria-hidden="true"></div>';
                    continue;
                }

                const selected=
                    d.getFullYear()===this.date.getFullYear() &&
                    d.getMonth()===this.date.getMonth() &&
                    d.getDate()===this.date.getDate();

                const cls=[
                    selected?"selected":"",
                    d.toDateString()===new Date().toDateString()?"today":""
                ].join(" ");

                html+=`
                <button type="button"
                    data-action="select-date"
                    data-date="${d.getFullYear()}-${d.getMonth()}-${d.getDate()}"
                    class="${cls}"
                    ${this.isDisabled(d)?"disabled":""}>
                    ${d.getDate()}
                </button>`;
            }

            html+="</div>";
        }

        html+=this.renderTime();

        html+=`
        <div class="dtp-footer">
            <button type="button" data-action="today"
                ${this.options.type==="time"?"hidden":""}>
                Today
            </button>

            <button type="button" data-action="clear">Clear</button>

            <button type="button" class="apply"
                data-action="apply">Apply</button>
        </div>`;

        this.popup.innerHTML=html;
    }

    apply() {
        if(this.options.type!=="date") {
            const h=this.popup.querySelector('[data-part="hour"]');
            const m=this.popup.querySelector('[data-part="minute"]');
            const ap=this.popup.querySelector('[data-part="ampm"]');

            if(h && m) {
                let hour=Number(h.value);
                const minute=Number(m.value);

                if(!Number.isInteger(hour) ||
                    !Number.isInteger(minute) ||
                    minute<0 || minute>59 ||
                    (this.options.timeFormat==="12h"
                        ? hour<1 || hour>12
                        : hour<0 || hour>23)) {
                    alert("Please enter a valid time.");
                    return;
                }

                if(this.options.timeFormat==="12h") {
                    hour=(hour%12)+(ap.value==="PM"?12:0);
                }

                this.date.setHours(hour,minute,0,0);
            }
        }

        this.updateInput();
        this.close();
    }

    setDate(value) {
        const d=this.parse(value);
        if(!d) throw new Error("Invalid date");

        this.date=d;
        this.view=new Date(d.getFullYear(),d.getMonth(),1);
        this.updateInput();
        this.render();
    }

    getDate() {
        return this.input.value ? new Date(this.date) : null;
    }

    destroy() {
        this.container.parentNode.insertBefore(
            this.input,this.container
        );
        this.container.remove();
    }
}

window.VanillaDateTimePicker=VanillaDateTimePicker;

})(window,document);

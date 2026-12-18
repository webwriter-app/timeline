import { LitElementWw } from "@webwriter/lit";
import { widgetMsg } from "@webwriter/lit/localize";
import { css, html, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { createRef, ref } from "lit/directives/ref.js";
import { TimelineDate, timelineDateConverter } from "../model/timeline-date";

export class DateInput extends LitElementWw {
    protected readonly msg = widgetMsg(this);

    /** The language dates are written in. The widget passes its own, since `lang` does not reach into its shadow tree. */
    @property({ type: String })
    accessor language: string = "";

    static styles = css`
        :host {
            display: inline-block;
            position: relative;
            overflow: hidden;
            max-inline-size: 100%;
            /* The input is taller than its text line (a 24 px target); the margin keeps the row as high as before. */
            margin-block: -3px;
        }

        input {
            max-inline-size: 100%;
            box-sizing: border-box;
            min-block-size: 24px;
            border: none;
            background: none;
            padding: 0;
            font: inherit;
            outline: none;
            field-sizing: content;
        }

        @media (pointer: coarse) {
            :host {
                margin-block: -13px;
            }

            input {
                min-block-size: 2.75rem;
            }
        }

        input:disabled {
            color: black;
            /* https://stackoverflow.com/questions/262158/disabled-input-text-color-on-ios */
            opacity: 1;
            -webkit-text-fill-color: black;
        }

        input::placeholder {
            color: var(--sl-color-gray-500);
        }
    `;

    private inputElement = createRef<HTMLInputElement>();

    focus(options?: FocusOptions) {
        const active = this.ownerDocument.activeElement;
        void this.updateComplete.then(() => {
            if (this.isConnected && this.ownerDocument.activeElement === active && !this.disabled) {
                this.inputElement.value?.focus(options);
            }
        });
    }

    @property({
        type: TimelineDate,
        reflect: true,
        attribute: true,
        converter: timelineDateConverter,
    })
    accessor value: TimelineDate | null = null;

    @state()
    private accessor internalValue = "";

    @property({ type: Boolean, attribute: true })
    accessor disabled: boolean = false;

    @property({ type: Boolean, attribute: true })
    accessor optional: boolean = false;

    @property({ type: String, attribute: true })
    accessor placeholder: string = "";

    private localizeErrorMessage(key: string): string {
        switch (key) {
            case "INVALID_YEAR":
                return this.msg("Invalid year");
            case "INVALID_MONTH":
                return this.msg("Invalid month");
            case "INVALID_DAY":
                return this.msg("Invalid day");
            case "YEAR_ZERO_INVALID":
                return this.msg("Year zero does not exist");
            case "INVALID_FORMAT":
                return this.msg("Invalid format");
            default:
                return this.msg("Invalid date");
        }
    }

    private onInputFocus() {
        this.internalValue = this.value?.toEuropeanString() ?? "";
        this.updateComplete.then(() => this.inputElement.value?.select());
    }

    private blurCausedByKeydown = false;

    private onInputKeydown(event: KeyboardEvent) {
        if (event.key !== "Enter" || event.isComposing || event.defaultPrevented) return;
        event.preventDefault();

        if (this.optional && this.internalValue.trim() === "") {
            this.value = null;
            this.blurCausedByKeydown = true;
            this.inputElement.value?.blur();
            return;
        }

        try {
            this.value = TimelineDate.fromEuropeanString(this.internalValue);
            this.inputElement.value?.setCustomValidity("");
            this.blurCausedByKeydown = true;
            this.inputElement.value?.blur();
        } catch (e) {
            this.inputElement.value?.setCustomValidity(this.localizeErrorMessage((e as Error).message));
            this.inputElement.value?.reportValidity();
        }
    }

    private onInputBlur(event: Event) {
        // If the blur was caused by pressing Enter, we have already handled it
        if (this.blurCausedByKeydown) {
            this.blurCausedByKeydown = false;
            return;
        }

        event.preventDefault();

        if (this.optional && this.internalValue.trim() === "") {
            this.value = null;
            return;
        }

        try {
            this.value = TimelineDate.fromEuropeanString(this.internalValue);
        } catch (e) {
            // Even if the date is invalid, revert to the last valid date on blur
            this.internalValue = this.value?.toLocalizedString(this.language) ?? "";
        }
    }

    protected updated(_changedProperties: PropertyValues): void {
        if (_changedProperties.has("value") || _changedProperties.has("language")) {
            this.internalValue = this.value?.toLocalizedString(this.language) ?? "";
        }

        if (_changedProperties.has("value")) {
            // Send update event if the value actually changed
            const oldValue = _changedProperties.get("value") as TimelineDate | null;
            const valueNotChanged =
                (oldValue === null && this.value === null) ||
                (oldValue && this.value && oldValue.compare(this.value) === 0);
            if (!valueNotChanged) {
                this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
            }
        }
    }

    render() {
        return html`<input
            ${ref(this.inputElement)}
            type="text"
            placeholder=${this.placeholder}
            .value=${this.internalValue}
            ?disabled=${this.disabled}
            @focus=${this.onInputFocus}
            @input=${(e: Event) => {
                this.internalValue = (e.target as HTMLInputElement).value;
                // Required, otherwise the validation popup would re-appear on every keystroke
                this.inputElement.value?.setCustomValidity("");
            }}
            @keydown=${this.onInputKeydown}
            @blur=${this.onInputBlur}
        />`;
    }
}

import { LitElementWw } from "@webwriter/lit";
import { localizer } from "@webwriter/lit/localize";
import { localizeOptions } from "../model/localize-options";
import { css, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";

/**
 * Former wrapper of an event title inside `webwriter-timeline-event`, with inline content. WebWriter migrates documents
 * that use it to `<h2 slot="title">` when it opens them.
 *
 * @deprecated Write the title as `<h2 slot="title">` directly inside `<webwriter-timeline-event>`.
 */
@customElement("webwriter-timeline-event-title")
export class WebwriterTimelineEventTitle extends LitElementWw {
    static styles = css`
        :host {
            display: block;
            font-weight: bold;
            min-block-size: 1lh;
            position: relative;
            word-break: break-word;
            overflow-wrap: break-word;
            overflow: hidden;
        }

        .show-placeholder::after {
            content: var(--placeholder-text);
            pointer-events: none;
            position: absolute;
            top: 0;
            left: 0;
            color: var(--sl-color-gray-500);
        }
    `;

    localize = localizer(this, localizeOptions);
    protected readonly msg = this.localize.msg;

    @state()
    private accessor showPlaceholder = true;

    private handleSlotChange(event: Event) {
        this.showPlaceholder =
            (event.target as HTMLSlotElement)
                .assignedNodes()
                .filter(
                    (node) =>
                        !(node.nodeType === Node.ELEMENT_NODE) ||
                        !(node as HTMLElement).classList.contains("ProseMirror-trailingBreak"),
                ).length == 0;
    }

    render() {
        return html`<slot
            style="--placeholder-text: '${this.msg("Title")}'"
            class=${classMap({ "show-placeholder": this.showPlaceholder })}
            @slotchange=${this.handleSlotChange}
        ></slot>`;
    }
}

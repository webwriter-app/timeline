import { LitElementWw } from "@webwriter/lit";
import type { MsgFn } from "@lit/localize";
import { localizer } from "@webwriter/lit/localize";
import { localizeOptions } from "../model/localize-options";
import SlButton from "@shoelace-style/shoelace/dist/components/button/button.component.js";
import SlIcon from "@shoelace-style/shoelace/dist/components/icon/icon.component.js";
import { ref } from "lit/directives/ref.js";
import SlTabGroup from "@shoelace-style/shoelace/dist/components/tab-group/tab-group.component.js";
import SlTabPanel from "@shoelace-style/shoelace/dist/components/tab-panel/tab-panel.component.js";
import SlTab from "@shoelace-style/shoelace/dist/components/tab/tab.component.js";
import "@shoelace-style/shoelace/dist/themes/light.css";
import ExclamationCircleIcon from "@tabler/icons/outline/exclamation-circle.svg";
import EyeSlashIcon from "@tabler/icons/outline/eye-off.svg";
import { computed, signal } from "@webwriter/lit";
import { css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { QuizContainer, QuizEvent } from "../components/quiz-container";
import { TimelineContainer } from "../components/timeline-container";
import type { WebwriterTimelineEvent } from "./webwriter-timeline-event";
import { TimelineDate } from "../model/timeline-date";
import { eventsFromCsv, eventsToCsv, ExchangeError } from "../model/timeline-exchange";
import {
    buildEvents,
    eventRecords,
    eventsFromFragment,
    eventsToDetails,
    recordsToParsed,
} from "../components/timeline-exchange";
import { Permissions } from "@webwriter/lit/permissions";

/**
 * A vertical timeline of dated events with a quiz in which readers drag each event title onto its date. Use it when
 * the order and dates of events matter: history, biographies, the development of an idea.
 * Children: only `<webwriter-timeline-event>` elements, in chronological order; the timeline and the quiz show them
 * in document order and do not sort them. Every complete event takes part in the quiz: a slot showing its date or range,
 * in document order, and a card with its title, in random order; its details stay out. Readers submit to see which
 * cards are right, then may try again.
 *
 * @part line - The vertical line of the timeline (also in the quiz panel).
 * @part marker - The dot of an event in the quiz panel. The dots in the timeline panel belong to `webwriter-timeline-event`.
 * @part card - A draggable event card (an event title) in the quiz panel.
 * @cssprop --ww-text-color - Text color.
 * @cssprop --ww-font-family - Font family.
 * @cssprop --ww-theme-accent-1 - Color of the line, the event dots, the tab track and the quiz result ring.
 * @cssprop --ww-theme-accent-2 - Pulse color of an event dot after the event moved because its date changed.
 */
@customElement("webwriter-timeline")
export class WebwriterTimeline extends LitElementWw {
    /** @internal */
    static scopedElements = {
        "sl-button": SlButton,
        "sl-icon": SlIcon,
        "sl-tab-group": SlTabGroup,
        "sl-tab-panel": SlTabPanel,
        "sl-tab": SlTab,
        "timeline-container": TimelineContainer,
        "quiz-container": QuizContainer,
    };

    static styles = css`
        :host {
            display: block;
            box-sizing: border-box;
            width: 100%;
            min-width: min(300px, 100%);
            max-width: 2100px;
            min-height: 6rem;
            block-size: auto;
            color: var(--ww-text-color, inherit);
            font-family: var(--ww-font-family, inherit);
        }

        sl-icon {
            margin-left: var(--sl-spacing-x-small);
        }

        sl-tab-panel::part(base) {
            padding: 0;
        }

        sl-tab-group {
            --track-color: var(--ww-theme-accent-1, black);
            --indicator-color: transparent;
        }

        sl-tab-group::part(body) {
            /* Required for the drag-and-drop interaction in the quiz panel */
            overflow: visible;
        }

        .hide {
            display: none;
        }

        .timeline-empty {
            display: flex;
            gap: var(--sl-spacing-small);
            align-items: center;
        }

        @media print {
            :host {
                min-width: 0;
                max-width: none;
            }

            /* The paper shows the active panel only: no tabs. */
            sl-tab-group::part(nav) {
                display: none;
            }
        }
    `;

    static options = {
        panels: {
            type: "select" as const,
            label: (widget: { msg: MsgFn }) => widget.msg("Visible panels"),
            options: [
                { value: "timeline+quiz", label: (widget: { msg: MsgFn }) => widget.msg("Timeline and Quiz") },
                { value: "timeline", label: (widget: { msg: MsgFn }) => widget.msg("Timeline only") },
                { value: "quiz", label: (widget: { msg: MsgFn }) => widget.msg("Quiz only") },
            ],
        },
    };

    static signals = {
        /**
         * The share of events the reader placed on their own date, from 0 to 1, once the quiz answers are submitted;
         * 0 before that and after Try Again or Reset. Not stored in the document.
         */
        score: { shape: "number", label: "Quiz score" },
        /** True once the reader has submitted the quiz answers; false before that and after Try Again or Reset. Not stored in the document. */
        complete: { shape: "boolean", label: "Quiz submitted" },
    };

    /** DOM and file conversions. The README describes the formats. */
    static convertFrom = {
        ol: "fromElement",
        ul: "fromElement",
        dl: "fromElement",
        details: "fromElement",
        ".csv": "importCsv",
        "text/csv": "importCsv",
    };

    static convertTo = {
        details: "toDetails",
        "text/csv": "exportCsv",
    };

    localize = localizer(this, { ...localizeOptions, drawer: true });
    protected readonly msg = this.localize.msg;

    /** Timeline has no author-granted permissions. The module supplies the edit mode and `data-ww-can="edit"`. */
    readonly #permissions = new Permissions(this);

    /**
     * Which panels readers see: `timeline+quiz` both as tabs (the default), `timeline` only the timeline, `quiz` only
     * the quiz (title cards and date slots; details stay hidden). Authors always see both while editing. With both, the
     * Timeline tab comes first and is open at the start whatever the order in the value (`quiz+timeline` is the same);
     * any other value shows only the timeline.
     */
    @property({ type: String, reflect: true, attribute: "panels" })
    accessor enabledPanels: "timeline" | "quiz" | "timeline+quiz" = "timeline+quiz";

    readonly #score = signal(0);
    readonly #complete = signal(false);

    /** @internal The readable signals that `static signals` declares. */
    readonly signals = {
        score: computed(() => this.#score.get()),
        complete: computed(() => this.#complete.get()),
    };

    @state()
    private accessor eventsForQuiz: QuizEvent[] = [];

    private eventsObserver = new MutationObserver((records) => {
        if (
            records.some(
                ({ target }) =>
                    target === this ||
                    target.parentElement === this ||
                    (target instanceof Element ? target : target.parentElement)?.closest(
                        'h2[slot="title"], webwriter-timeline-event-title',
                    ),
            )
        ) {
            this.updateEventsForQuiz();
        }
    });

    /** The panels the author enabled in the `panels` attribute, e.g. "timeline+quiz". All of them if it is absent. */
    private get panelsForReaders() {
        const chosen = this.getAttribute("panels")?.split("+");
        return ["timeline", "quiz"].filter((panel) => !chosen || chosen.includes(panel));
    }

    connectedCallback() {
        super.connectedCallback();
        this.eventsObserver.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
        this.updateEventsForQuiz();
    }

    disconnectedCallback() {
        this.eventsObserver.disconnect();
        super.disconnectedCallback();
    }

    focus(options?: FocusOptions) {
        const events = this.querySelectorAll<WebwriterTimelineEvent>(":scope > webwriter-timeline-event");
        const event = events.length === 1 ? events[0] : null;
        if (event && !event.date && !event.textContent.trim() && event.children.length === 2 &&
            event.children[0].matches('h2[slot="title"]') && event.children[1].matches("p:empty")) {
            event.focus(options);
        } else {
            super.focus(options);
        }
    }

    protected firstUpdated() {
        // WebWriter loads the event widget separately from the timeline.
        customElements.whenDefined("webwriter-timeline-event").then(() => {
            if (this.isConnected) this.updateEventsForQuiz();
        });
    }

    private updateEventsForQuiz() {
        if (!customElements.get("webwriter-timeline-event")) return;

        const eventsForQuiz: QuizEvent[] = [];
        for (const child of this.children) {
            if (!(child instanceof HTMLElement) || child.tagName !== "WEBWRITER-TIMELINE-EVENT") continue;

            const event = child as WebwriterTimelineEvent;
            const titles = event.querySelectorAll(':scope > h2[slot="title"], :scope > webwriter-timeline-event-title');
            const titleElement = titles.length === 1 ? titles[0] : null;
            if (!event.date || !titleElement || titleElement.textContent.trim() === "") continue;

            eventsForQuiz.push({
                id: event.id,
                titleHtml: titleElement.innerHTML.trim(),
                date: event.date,
                endDate: event.endDate,
            });
        }
        this.eventsForQuiz = eventsForQuiz;
    }

    /** Takes over the events of a copied list, description list or `details` elements. */
    fromElement(fragment: DocumentFragment) {
        const parsed = eventsFromFragment(fragment);
        if (parsed.length === 0) return false;
        this.replaceChildren("\n", ...buildEvents(this.ownerDocument, parsed).flatMap((event) => [event, "\n"]));
    }

    /** The events as `details` elements, or `null` when there are none. */
    toDetails() {
        const fragment = eventsToDetails(this, this.lang);
        return fragment.childElementCount ? fragment : null;
    }

    /** Reads the whole file first. The returned function replaces all events. */
    async importCsv(file: File) {
        let parsed;
        try {
            parsed = recordsToParsed(this.ownerDocument, eventsFromCsv(await file.text()));
        } catch (error) {
            if (!(error instanceof ExchangeError)) throw error;
            if (error.code === "columns") throw new Error(this.msg("The file needs a date column and a title column."));
            if (error.code === "date") throw new Error(`${this.msg("The date is not valid in row")} ${error.row}.`);
            throw new Error(this.msg("The file contains no events."));
        }
        return () => {
            this.replaceChildren("\n", ...buildEvents(this.ownerDocument, parsed).flatMap((event) => [event, "\n"]));
        };
    }

    /** The events as the file `timeline.csv` (columns `date`, `end_date`, `title`, `details`), or `null` when there are none. */
    exportCsv() {
        const records = eventRecords(this);
        if (records.length === 0) return null;
        return new File([eventsToCsv(records)], "timeline.csv", { type: "text/csv" });
    }

    private quizStateChanged(event: CustomEvent<{ score: number; complete: boolean }>) {
        this.#score.set(event.detail.score);
        this.#complete.set(event.detail.complete);
    }

    private addEvent(event: CustomEvent) {
        event.stopPropagation();
        const newEvent = document.createElement("webwriter-timeline-event");
        const title = document.createElement("h2");
        title.slot = "title";
        newEvent.append(title, document.createElement("p"));
        this.appendChild(newEvent);
        newEvent.focus();
    }

    private dateChanged(event: Event) {
        event.stopPropagation();

        // When the date of an event changes, we need to reorder the events.
        const target = event.target as WebwriterTimelineEvent;
        const targetDate = target.date;

        let oldPos = Array.from(this.children).indexOf(target);
        let inserted = false;

        if (targetDate) {
            for (const child of this.children) {
                if ("date" in child && child.date) {
                    // Move the target before the first event with a date greater than the target's date
                    // (i.e. at the end of all events with a date less than or equal to the target's date)
                    if (targetDate.compare(child.date as TimelineDate) < 0) {
                        this.insertBefore(target, child);
                        inserted = true;
                        break;
                    }
                } else {
                    // Once we reach an event without a date, we can insert the target before it
                    // as all previous events have a date less than or equal to the target's date
                    this.insertBefore(target, child);
                    inserted = true;
                    break;
                }
            }
        }
        // If no event was found with a date greater than the target's date, append it to the end
        if (!inserted) this.appendChild(target);

        if (oldPos !== Array.from(this.children).indexOf(target)) {
            // For some reason, the element instance actually changes during reordering,
            // so we need to use a timeout and search for the updated instance to trigger the animation.
            setTimeout(() => {
                const updatedTarget = Array.from(this.children).find(
                    (child) => child.id === target.id,
                ) as WebwriterTimelineEvent;
                updatedTarget?.showMovedAnimation();
            }, 0);
        }
    }

    private initTabGroup(element?: Element) {
        const tabs = element as SlTabGroup | undefined;
        // Select the first tab whenever the tab group is mounted, including after an empty state.
        tabs?.updateComplete.then(() => {
            if (tabs.isConnected) tabs.show("timeline");
        });
    }

    private Quiz() {
        return html`<quiz-container exportparts="line, marker, card" @quiz-state=${this.quizStateChanged} .events=${this.eventsForQuiz} .language=${this.lang}></quiz-container>`;
    }

    private Timeline() {
        return html`<timeline-container
            exportparts="line"
            @add-event=${this.addEvent}
            @date-changed=${this.dateChanged}
        >
            <slot></slot>
        </timeline-container>`;
    }

    private PanelIcon(panelName: string) {
        if (!this.panelsForReaders.includes(panelName)) {
            return html`<sl-icon data-ww-can="edit" src=${EyeSlashIcon} label=${this.msg("(disabled)")}></sl-icon>`;
        } else {
            return nothing;
        }
    }

    private TabGroup() {
        if (!this.#permissions.editing && this.eventsForQuiz.length === 0) {
            // Keep authored events slotted while the timeline itself is hidden.
            return html`<slot class="hide"></slot>
                <div class="timeline-empty">
                    <sl-icon src=${ExclamationCircleIcon}></sl-icon>
                    ${this.msg("Timeline is empty.")}
                </div>`;
        }

        // Authors see every panel, readers the enabled ones.
        const visible = this.#permissions.editing ? ["timeline", "quiz"] : this.panelsForReaders;
        if (visible.length < 2) {
            return visible[0] === "quiz" ? html`<slot class="hide"></slot>${this.Quiz()}` : this.Timeline();
        }

        return html`<sl-tab-group ${ref(this.initTabGroup)} activation="manual">
            <sl-tab slot="nav" panel="timeline">${this.msg("Timeline")}${this.PanelIcon("timeline")}</sl-tab>
            <sl-tab slot="nav" panel="quiz">${this.msg("Quiz")}${this.PanelIcon("quiz")}</sl-tab>
            <sl-tab-panel name="timeline">${this.Timeline()}</sl-tab-panel>
            <sl-tab-panel name="quiz">${this.Quiz()}</sl-tab-panel>
        </sl-tab-group>`;
    }

    render() {
        return html`${this.TabGroup()}`;
    }
}

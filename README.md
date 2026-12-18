<!-- webwriter:metadata:start -->
# Timeline (`@webwriter/timeline@3.3.0`)
[License: MIT](LICENSE) · Version 3.3.0 · `npm install @webwriter/timeline`

Create and explore timelines, then test what you know.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
Use `<webwriter-timeline>` when the dates and order of events matter: history, biographies, the development of an idea or technology. Readers explore the events on a vertical line, and a quiz asks them to drag each event title onto its date.

## Structure

```html
<webwriter-timeline panels="timeline+quiz">
  <webwriter-timeline-event date="1914-07-28" enddate="1918-11-11">
    <h2 slot="title">First World War</h2>
    <p>Details: paragraphs, lists, images or iframes.</p>
  </webwriter-timeline-event>
  <webwriter-timeline-event date="1929-10-24">
    <h2 slot="title">Wall Street Crash</h2>
    <p></p>
  </webwriter-timeline-event>
</webwriter-timeline>
```

## Writing events

- Write only the precision you know: `1792`, or `1792-08` when the day is uncertain. For 753 BCE write `-0752`.
- Write dates in the Gregorian calendar as history books usually give them, such as `1917-11-07` for the October Revolution (25 October in Russia's Julian calendar); the widget does not convert between calendars.
- Make each title understandable on its own and free of its date or year, also inside a name (not "1969: Moon landing" or "The revolutions of 1848"). Give events distinct dates, since a card only counts as correct on the slot of its own event.
- The quiz matches cards to slots by the events' `id`s. WebWriter gives every event without an `id` a unique one, so markup inserted in WebWriter can leave them out; outside WebWriter, give each event a unique `id`.

## Conversions and CSV

- An `ol`, `ul`, `dl` or a series of `details` elements converts into a timeline, sorted by date, and a timeline converts into `details` elements. A list item, a `dt` or a `summary` starts with the date or range (ISO 8601 such as `1815-12-10`, the form `10.12.1815`, or a `time` element with `datetime`), then the title; what follows is the details.
- CSV import (`.csv`, UTF-8, comma or semicolon separated) needs a header row with a date and a title column; end date and details columns are optional. It replaces all events. Export writes `timeline.csv` with the columns `date`, `end_date`, `title` and `details`. CSV keeps plain text only: formatting, links and images in the details are dropped, and each detail element becomes one line.

## Print and limitations

Print shows the active panel without tabs and controls; the quiz prints as a worksheet with the event cards and empty date boxes. Vertical layout only. Dates without times of day.
<!-- webwriter:manual:end -->

<!-- webwriter:reference:start -->
## Usage
Each widget is a custom element with a script and a stylesheet. From a CDN:

```html
<link href="https://cdn.jsdelivr.net/npm/@webwriter/timeline/dist/widgets/webwriter-timeline.css" rel="stylesheet">
<script type="module" src="https://cdn.jsdelivr.net/npm/@webwriter/timeline/dist/widgets/webwriter-timeline.js"></script>
<webwriter-timeline></webwriter-timeline>
```

With a bundler, run `npm install @webwriter/timeline` and import `@webwriter/timeline/widgets/webwriter-timeline.js`.

## `WebwriterTimeline` (`<webwriter-timeline>`)

A vertical timeline of dated events with a quiz in which readers drag each event title onto its date. Use it when
the order and dates of events matter: history, biographies, the development of an idea.
Children: only `<webwriter-timeline-event>` elements, in chronological order; the timeline and the quiz show them
in document order and do not sort them. Every complete event takes part in the quiz: a slot showing its date or range,
in document order, and a card with its title, in random order; its details stay out. Readers submit to see which
cards are right, then may try again.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `enabledPanels` (`panels`) | `"timeline" \| "quiz" \| "timeline+quiz"` | Which panels readers see: `timeline+quiz` both as tabs (the default), `timeline` only the timeline, `quiz` only the quiz (title cards and date slots; details stay hidden). Authors always see both while editing. With both, the Timeline tab comes first and is open at the start whatever the order in the value (`quiz+timeline` is the same); any other value shows only the timeline. | `"timeline+quiz"` |

**Signals:**
- `score` (number): The share of events the reader placed on their own date, from 0 to 1, once the quiz answers are submitted; 0 before that and after Try Again or Reset. Not stored in the document.
- `complete` (boolean): True once the reader has submitted the quiz answers; false before that and after Try Again or Reset. Not stored in the document.

**CSS parts:**
- `line`: The vertical line of the timeline (also in the quiz panel).
- `marker`: The dot of an event in the quiz panel. The dots in the timeline panel belong to `webwriter-timeline-event`.
- `card`: A draggable event card (an event title) in the quiz panel.

**CSS properties:**
- `--ww-text-color`: Text color.
- `--ww-font-family`: Font family.
- `--ww-theme-accent-1`: Color of the line, the event dots, the tab track and the quiz result ring.
- `--ww-theme-accent-2`: Pulse color of an event dot after the event moved because its date changed.

**Methods:**
- `fromElement(fragment)`: Takes over the events of a copied list, description list or `details` elements.
- `toDetails()`: The events as `details` elements, or `null` when there are none.
- `importCsv([file])`: Reads the whole file first. The returned function replaces all events.
- `exportCsv()`: The events as the file `timeline.csv` (columns `date`, `end_date`, `title`, `details`), or `null` when there are none.

**Other methods:** `focus(options)`

**Editing config:** `resize: inline` · `content: webwriter-timeline-event*` · `uninsertable: true` · `label: Timeline`

## `WebwriterTimelineEvent` (`<webwriter-timeline-event>`)

One dated event, only as a direct child of `<webwriter-timeline>`. Children: first exactly one `<h2 slot="title">`,
then at least one flow element with the details (an empty `<p></p>` when there are none). The date or range is
shown above the title in the reader's language. An event without a valid `date` or a non-empty title is hidden
from readers and left out of the quiz.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `date` | `TimelineDate \| null \| undefined` | Start date (required): ISO 8601 `YYYY`, `YYYY-MM` or `YYYY-MM-DD` with at least four year digits (`0476`, not `476`) and two-digit months and days (`1969-7-20` is read as the year 1969 alone), shown at the precision written in the timeline and on the quiz slot. Years BCE are astronomical, n BCE is `-(n-1)`, and are shown with an era: `0000` is 1 BC, `-0043-03-15` is 15 March 44 BC. An impossible date such as `1969-02-30` counts as no date. The widget obfuscates the value as `$…` on load. | - |
| `enddate` | `TimelineDate \| null \| undefined` | Optional end date of an event that spans a period, in the format of `date` and not before it (not checked), such as `date="1914-07-28" enddate="1918-11-11"`. The timeline and the quiz slot show the range. | - |

**Properties:**
- `editorStates`: Native editor states for this event. These stay out of authored HTML.
- `isIncomplete`: `true` when the event has no valid date or no single non-empty title; readers do not see such an event.

**Slots:**
- `title`: Exactly one `<h2 slot="title">` with the event title: inline content, shown in bold and used as the quiz card, so it should not give the date away.
- default: The details: flow content such as paragraphs, lists, images or iframes, which shrink to the event's width. Shown in the timeline panel only, never in the quiz.

**Events:**
- `date-changed`: When an author changes the start date in the date field; the timeline then moves the event to its chronological place.

**CSS parts:**
- `marker`: The dot on the timeline line.
- `edge`: The selectable left edge in edit mode.
- `reorder-hint`: Guidance to change the date to reorder the event.

**Methods:** `focus(options)`

**Editing config:** `movable: false` · `resize: none` · `content: h2 flow+` · `uninsertable: true` · `label: Timeline Event`

## Legacy elements
Kept so that existing documents still work; do not use them in new content.

- `<webwriter-timeline-event-title>`: Former wrapper of an event title inside `webwriter-timeline-event`, with inline content. WebWriter migrates documents that use it to `<h2 slot="title">` when it opens them. Write the title as `<h2 slot="title">` directly inside `<webwriter-timeline-event>`.
- `<webwriter-timeline-event-details>`: Former wrapper of an event's details inside `webwriter-timeline-event`, with flow content. WebWriter migrates documents that use it when it opens them: the children move into the event (into a `div` when the wrapper had attributes). Put the detail content (paragraphs, lists, images) directly into `<webwriter-timeline-event>` after its title.

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>Women In Tech: <code>&lt;webwriter-timeline&gt;</code></summary>

```html
<webwriter-timeline>
    <webwriter-timeline-event date="1815-12-10" enddate="1852-11-27">
        <h2 slot="title">Ada Lovelace</h2>
            <p>
                Women&nbsp;have been programming since before it was a thing. Take
                <a style="color:inherit;text-decoration:underline" href="https://en.wikipedia.org/wiki/Ada_Lovelace">Ada Lovelace</a>: Daughter of Lord Byron, she's
                often credited as the first computer programmer. Her work on
                <a style="color:inherit;text-decoration:underline" href="https://en.wikipedia.org/wiki/Analytical_Engine">Charles Babbage's Analytical Engine</a>
                contains notes of the first machine-implemented algorithm.
            </p>
            <picture style="width: 300px; display: block">
                <img alt="Portrait of Ada Lovelace" src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Ada_Lovelace_portrait.jpg/960px-Ada_Lovelace_portrait.jpg">
            </picture>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1943-06-05">
        <h2 slot="title">The First Computer</h2>
            <p>
                Code named "Project PX" and funded by the United States Army, the first general-purpose computer was the
                Electronic Numerical Integrator And Computer (ENIAC). It was developed at the University of
                Pennsylvania's Moore School of Electrical Engineering.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1943-07" enddate="1946">
        <h2 slot="title">... And The Women Who Made It Work</h2>
            <p>
                The ENIAC programmers included a number of women: Jean Bartik, Marlyn Wescoff Meltzer, Ruth Lichterman
                Teitelbaum, Kay McNulty Mauchly Antonelli, Frances Spence, and Frances Elizabeth "Betty" Holberton.
                Despite their groundbreaking work, the Army never released the names of the women who worked on the
                ENIAC, and they were largely forgotten until Kathy Kleiman discovered their story in 1985.
            </p>
            <iframe title="The women who programmed ENIAC" loading="lazy" src="https://www.youtube.com/embed/aPweFhhXFvY"></iframe>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1948-03-14">
        <h2 slot="title">Edith Clarke: Bucking The Trend</h2>
            <p>
                <q>There is no demand for women engineers, as such, as there are for women doctors; but there's always
                    a demand for anyone who can do a good piece of work.</q>
                <cite>Edith Clarke, first female professor of electrical engineering in the United States</cite>
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1951">
        <h2 slot="title">Rózsa Péter: The Poet of Recursion</h2>
            <p>
                Hungarian-born Rózsa Péter studied number theory and poetry before becoming interested in the idea that
                would become recursion theory. She published her paper "Recursive Functions" in 1951, but it wasn't
                until the mid-50's that she began to apply her work to the realm of computers.
            </p>
            <iframe title="Reduction in recursion theory on Wikipedia" loading="lazy" src="https://en.wikipedia.org/wiki/Reduction_(recursion_theory)"></iframe>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1952">
        <h2 slot="title">Grace Hopper Invents The Compiler</h2>
            <p>
                In her career with the Navy, Rear Admiral Grace Hopper worked on the first commercial computer (UNIVAC)
                and laid the groundwork for the programming language COBOL. But her most notable invention was the
                compiler, which can transform a source language into binary code. (In other words, it can translate the
                code you and I write into 0s and 1s.) She developed it in 1952, but she said "Nobody would touch it.
                They told me computers could only do arithmetic."
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1956" enddate="1962">
        <h2 slot="title">Contributions To Space Exploration</h2>
            <p>
                One of the first African-American women to earn a Ph.D in mathematics, Evelyn Boyd Granville focused on
                aeronautics and space during her career. In 1956, she worked with NASA and IBM on Project Mercury, the
                first manned space flight. She worked with NASA again a few years later on the Apollo Project.
            </p>
            <iframe title="Women in space exploration" loading="lazy" src="https://www.youtube.com/embed/NMXj-49xu2Q"></iframe>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1958">
        <h2 slot="title">The First PHD in Computer Science</h2>
            <p>
                One of the first women (if not the first woman) to earn a Ph.D in computer science, Sister Mary Kenneth
                Keller also contributed to the development of the BASIC language during her time at Dartmouth College.
                She then founded the computer science department at Clarke College and directed it for the next 20
                years.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1972">
        <h2 slot="title">Karen Spärck Jones Makes Search Possible</h2>
            <p>
                A professor at Cambridge Computer Laboratory, Spärck Jones was interested in natural language processing
                and information retrieval. In 1972, she introduced the concept of inverse document frequency, which most
                search engines still rely on.
            </p>
            <iframe title="Karen Spärck Jones and information retrieval" loading="lazy" src="https://www.youtube.com/embed/4-DyVzj-f3c"></iframe>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1985">
        <h2 slot="title">"The Mother of the Internet"</h2>
            <p>
                Often called "the Mother of the Internet," Radia Perlman's work on spanning tree protocol enabled the
                development of modern networking. She holds more than 100 patents, which is what mothers do best.
            </p>
            <iframe title="Radia Perlman and computer networks" loading="lazy" src="https://www.youtube.com/embed/I7FYG-XVgk4"></iframe>
    </webwriter-timeline-event>
</webwriter-timeline>
```

</details>

<details>
<summary>History Of Olympic Games: <code>&lt;webwriter-timeline&gt;</code></summary>

```html
<webwriter-timeline>
    <webwriter-timeline-event date="-0775">
        <h2 slot="title">Ancient Olympic Games</h2>
            <p>
                The first written evidence of the official Games dates from 776 BC, when the Greeks began measuring time
                in Olympiads, or the duration between each edition of the Olympic Games. The first Olympic Games were
                held every four years in honour of the god Zeus. From then on, a number of artistic activities such as
                music, singing, poetry and theatre were organised at the Pythian or Delphic Games (a separate event to
                the Games held in Olympia), linking culture and sport right from the beginning of the Games.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="0393">
        <h2 slot="title">Ban of Olympic Games</h2>
            <p>
                In 393 AD, the Roman Emperor Theodosius I banned the Olympic Games for religious reasons, claiming that
                they encouraged paganism. They were not revived until the modern era.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1894-06-16" enddate="1894-06-23">
        <h2 slot="title">Olympic Games Revived in Paris</h2>
            <p>
                A number of initiatives to re-establish an international sporting event were attempted at the end of the
                19th century, but failed due to the lack of coordination among the worldwide sporting movement - until
                one man decided to bring the main stakeholders together in Paris.
            </p>
            <p>
                The Olympic Games were therefore revived at the first Olympic Congress, organised by Baron Pierre de
                Coubertin and held at the Grand Amphitheatre at the Sorbonne University from 16 to 23 June 1894. Two
                thousand people attended, including 58 French delegates representing 24 sports organisations and clubs,
                and 20 delegates from Belgium, Great Britain, Greece, Ireland, Italy, Russia, Spain, Sweden and the
                United States representing 13 foreign sports federations.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1896-04">
        <h2 slot="title">First Modern Olympic Games</h2>
            <p>
                The first Olympic Games of the modern era took place in Athens, in the country where the original Games
                took place in Antiquity, in April 1896.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1900">
        <h2 slot="title">
            Women Competed for the First Time in the Olympic Games
        </h2>
            <p>Paris hosted the second Games in 1900.</p>
            <p>
                The Paris 1900 Olympic Games saw women compete for the first time. The first female Olympic champion was
                Charlotte Cooper, a British tennis player who won Wimbledon five times. Out of a total of 997 athletes,
                22 were women, competing in just five sports:
                <a style="color:inherit;text-decoration:underline" href="https://www.paris2024.org/en/sport/tennis/">tennis</a>,
                <a style="color:inherit;text-decoration:underline" href="https://www.paris2024.org/en/sport/sailing/">sailing</a>, croquet,
                <a style="color:inherit;text-decoration:underline" href="https://www.olympics.com/en/news/the-history-of-the-olympic-games">equestrian events</a> and
                <a style="color:inherit;text-decoration:underline" href="https://www.paris2024.org/en/sport/golf/">golf</a>.
            </p>
    </webwriter-timeline-event>
    <webwriter-timeline-event date="1904">
        <h2 slot="title">
            First Olympic Games Open to Athletes with Disabilities
        </h2>
            <p>
                The 1904 Olympic Games in St. Louis (Missouri) were the first to distribute gold, silver and bronze
                medals, and also included the first known disabled athlete to compete in the Olympic Games, George
                Eyser. He won six medals in gymnastics, three of which were gold.
            </p>
         </webwriter-timeline-event><webwriter-timeline-event date="1912">
        <h2 slot="title">
            First Olympic Games with Athletes from Five Continents
        </h2>
            <p>
                The Olympic Games in Stockholm in 1912 were the first to include competitors from all five continents
                represented by the Olympic rings. It was also the year that women made their debut in the swimming
                events.
            </p>
    </webwriter-timeline-event></webwriter-timeline>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Timeline (`@webwriter/timeline/snippets/webwriter-timeline.html`), Women In Tech (`@webwriter/timeline/snippets/women-in-tech.html`), History Of Olympic Games (`@webwriter/timeline/snippets/history-of-olympic-games.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Signals are values a widget publishes; a widget with an id publishes them as `#id[signal]`, which another widget's effect attribute reads. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@2.0.0*

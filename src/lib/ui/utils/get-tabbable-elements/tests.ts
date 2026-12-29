import { afterEach, describe, expect, onTestFinished, test } from "vitest";

import { getTabbableElements } from ".";

function setup(html: string) {
	const root = document.createElement("div");
	root.innerHTML = html;
	document.body.appendChild(root);

	return root;
}

function ids(elements: HTMLElement[]) {
	return elements.map((element) => element.id);
}

describe("getTabbableElements", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	test("returns tabbable elements in DOM order", () => {
		const root = setup(`
			<a id="a" href="#">link</a>
			<button id="b">button</button>
			<input id="c" />
			<select id="d"></select>
			<textarea id="e"></textarea>
			<div id="f" tabindex="0"></div>
		`);

		expect(ids(getTabbableElements(root))).toEqual([
			"a",
			"b",
			"c",
			"d",
			"e",
			"f",
		]);
	});

	test("excludes disabled controls and negative tabindex", () => {
		const root = setup(`
			<button id="a" disabled>a</button>
			<input id="b" disabled />
			<div id="c" tabindex="-1"></div>
			<a id="d">no href</a>
			<button id="e">e</button>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["e"]);
	});

	test("includes contenteditable except when false", () => {
		const root = setup(`
			<div id="a" contenteditable></div>
			<div id="b" contenteditable="true"></div>
			<div id="c" contenteditable="plaintext-only"></div>
			<div id="d" contenteditable="false"></div>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["a", "b", "c"]);
	});

	// happy-dom renders <audio> as display: none by default, unlike browsers.
	test("includes summary and media with controls", () => {
		const root = setup(`
			<details><summary id="a">s</summary>content</details>
			<audio id="b" controls style="display: block"></audio>
			<video id="c" controls></video>
			<audio id="d"></audio>
			<video id="e"></video>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["a", "b", "c"]);
	});

	test("excludes hidden and non-rendered elements", () => {
		const root = setup(`
			<button id="a" hidden>a</button>
			<button id="b" style="display: none">b</button>
			<button id="c" style="visibility: hidden">c</button>
			<div hidden><button id="d">d</button></div>
			<div style="display: none"><button id="e">e</button></div>
			<div style="visibility: hidden"><button id="f">f</button></div>
			<div style="visibility: hidden">
				<button id="g" style="visibility: visible">g</button>
			</div>
			<button id="h">h</button>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["g", "h"]);
	});

	test("excludes inert subtrees", () => {
		const root = setup(`
			<button id="a" inert>a</button>
			<div inert><button id="b">b</button></div>
			<button id="c">c</button>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["c"]);
	});

	test("keeps only the checked radio of a group", () => {
		const root = setup(`
			<input id="a" type="radio" name="g" />
			<input id="b" type="radio" name="g" checked />
			<input id="c" type="radio" name="g" />
		`);

		expect(ids(getTabbableElements(root))).toEqual(["b"]);
	});

	test("keeps the first enabled radio when none is checked", () => {
		const root = setup(`
			<input id="a" type="radio" name="g" disabled />
			<input id="b" type="radio" name="g" />
			<input id="c" type="radio" name="g" />
		`);

		expect(ids(getTabbableElements(root))).toEqual(["b"]);
	});

	test("keeps one radio per name and per form", () => {
		const root = setup(`
			<input id="a" type="radio" name="x" />
			<input id="b" type="radio" name="x" />
			<input id="c" type="radio" name="y" />
			<input id="d" type="radio" name="y" />
			<form><input id="e" type="radio" name="x" /><input id="f" type="radio" name="x" /></form>
			<input id="g" type="radio" />
			<input id="h" type="radio" />
		`);

		expect(ids(getTabbableElements(root))).toEqual(["a", "c", "e", "g", "h"]);
	});

	test("ignores a checked radio that is not tabbable", () => {
		const root = setup(`
			<input id="a" type="radio" name="g" />
			<input id="b" type="radio" name="g" checked disabled />
		`);

		expect(ids(getTabbableElements(root))).toEqual(["a"]);
	});

	test("returns an empty list when nothing is tabbable", () => {
		expect(getTabbableElements(setup("<p>text</p>"))).toEqual([]);
	});

	test("falls back to computed styles when checkVisibility is missing", () => {
		const original = Object.getOwnPropertyDescriptor(
			Element.prototype,
			"checkVisibility",
		) as PropertyDescriptor;
		Object.defineProperty(Element.prototype, "checkVisibility", {
			value: undefined,
			configurable: true,
		});
		onTestFinished(() => {
			Object.defineProperty(Element.prototype, "checkVisibility", original);
		});
		const root = setup(`
			<button id="a" style="display: none">a</button>
			<div style="display: none"><button id="b">b</button></div>
			<button id="c">c</button>
		`);

		expect(ids(getTabbableElements(root))).toEqual(["c"]);
	});
});

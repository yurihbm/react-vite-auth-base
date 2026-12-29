import type { Meta, StoryObj } from "@storybook/react-vite";
import type { DialogProps } from ".";

import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@lib/ui/components/button";

import { Dialog } from ".";

const meta: Meta<DialogProps> = {
	component: Dialog,
	argTypes: {
		size: {
			options: ["sm", "md", "lg"],
			control: {
				type: "select",
			},
		},
	},
};

export default meta;

type DialogStory = StoryObj<DialogProps>;

export const Default: DialogStory = {
	render: function Render(args) {
		const [open, setOpen] = useState(false);

		return (
			<>
				<Button onClick={() => setOpen(true)}>Open dialog</Button>
				<Dialog
					{...args}
					open={open}
					onClose={() => setOpen(false)}
					title="Delete project"
					description="This action cannot be undone."
					footer={
						<>
							<Button color="subtle" onClick={() => setOpen(false)}>
								Cancel
							</Button>
							<Button color="danger" onClick={() => setOpen(false)}>
								Delete
							</Button>
						</>
					}
				>
					<p className="text-sm text-foreground-muted">
						Are you sure you want to delete this project? All of its data will
						be permanently removed.
					</p>
				</Dialog>
			</>
		);
	},
};

export const Stacked: DialogStory = {
	render: function Render(args) {
		const [firstOpen, setFirstOpen] = useState(false);
		const [secondOpen, setSecondOpen] = useState(false);

		return (
			<>
				<Button onClick={() => setFirstOpen(true)}>Open first dialog</Button>
				<Dialog
					{...args}
					open={firstOpen}
					onClose={() => setFirstOpen(false)}
					title="First dialog"
					description="This dialog can open another one on top of it."
					footer={
						<Button color="subtle" onClick={() => setFirstOpen(false)}>
							Close
						</Button>
					}
				>
					<Button onClick={() => setSecondOpen(true)}>
						Open second dialog
					</Button>
				</Dialog>
				<Dialog
					{...args}
					open={secondOpen}
					onClose={() => setSecondOpen(false)}
					title="Second dialog"
					description="Rendered above the first dialog."
					footer={
						<Button color="subtle" onClick={() => setSecondOpen(false)}>
							Close
						</Button>
					}
				>
					<p className="text-sm text-foreground-muted">
						This dialog was opened from the first one and stacks on top of it.
					</p>
				</Dialog>
			</>
		);
	},
};

export const LocksScrollWithoutLayoutShift: DialogStory = {
	render: function Render(args) {
		const [open, setOpen] = useState(false);

		return (
			<>
				<div style={{ height: "300vh" }} />
				<div style={{ position: "fixed", top: 16, left: 16 }}>
					<Button onClick={() => setOpen(true)}>Open dialog</Button>
				</div>
				<Dialog
					{...args}
					open={open}
					onClose={() => setOpen(false)}
					title="Scroll lock"
					description="The page behind keeps its width and position."
				>
					<p className="text-sm text-foreground-muted">Body</p>
				</Dialog>
			</>
		);
	},
	play: async ({ canvasElement }) => {
		const root = document.documentElement;
		const canvas = within(canvasElement);

		window.scrollTo(0, 120);
		const widthBefore = root.clientWidth;
		const scrollBefore = window.scrollY;

		await userEvent.click(canvas.getByRole("button", { name: "Open dialog" }));
		await waitFor(() =>
			expect(document.querySelector("[data-dialog-overlay]")).not.toBeNull(),
		);

		expect(getComputedStyle(root).overflow).toBe("hidden");
		expect(root.clientWidth).toBe(widthBefore);
		expect(window.scrollY).toBe(scrollBefore);

		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(document.querySelector("[data-dialog-overlay]")).toBeNull(),
		);

		expect(root.clientWidth).toBe(widthBefore);
		expect(getComputedStyle(root).overflow).not.toBe("hidden");
	},
};

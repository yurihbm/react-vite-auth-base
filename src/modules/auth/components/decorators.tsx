import type { Decorator } from "@storybook/react-vite";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";

import { StepUpProvider } from "@modules/auth/providers/step-up";

/**
 * Storybook decorator that provides the query client, router and step-up the
 * auth forms need, without touching the network until a form is submitted.
 */
export const withAuthProviders: Decorator = (Story) => {
	const queryClient = new QueryClient();
	// Not `RouterProvider`: it renders the story later, possibly after its test is
	// over, and its error boundary hides render errors from the test run.
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory(),
	});

	return (
		<QueryClientProvider client={queryClient}>
			<RouterContextProvider router={router}>
				<StepUpProvider>
					<Story />
				</StepUpProvider>
			</RouterContextProvider>
		</QueryClientProvider>
	);
};

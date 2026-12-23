import { mock } from "bun:test";

// Bun shares module mocks across test files.
export const getAgentDir = mock(() => "");
mock.module("@earendil-works/pi-coding-agent", () => ({
	DEFAULT_COMPACTION_SETTINGS: {},
	getAgentDir,
	stripFrontmatter: (text: string) => text.replace(/^---[\s\S]*?---\n/, ""),
}));

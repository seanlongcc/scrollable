import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SourceDialog, type SourceDialogProps } from "./source-add-dialog";
import { defaultSourceAddFormState } from "./source-add-state";

describe("SourceDialog", () => {
  it("offers stacked grouping for URL sources", () => {
    render(<SourceDialog {...dialogProps({ sourceKind: "url" })} />);

    expect(
      screen.getByRole("button", { name: "Add sources as one stacked source" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Add sources as separate sources" }),
    ).toBeInTheDocument();
  });
});

function dialogProps(
  overrides: Partial<SourceDialogProps> = {},
): SourceDialogProps {
  return {
    open: true,
    onOpenChange: vi.fn(),
    sourceKind: "local",
    sourceAddForm: defaultSourceAddFormState(),
    onSourceAddFormChange: vi.fn(),
    isLoading: false,
    sourceGroupingMode: "stacked",
    setSourceKind: vi.fn(),
    setSourceGroupingMode: vi.fn(),
    openUrlSource: vi.fn(),
    fetchRedditFeed: vi.fn(),
    addLocalFiles: vi.fn(),
    selectLocalFilesWithHandles: vi.fn(),
    selectLocalFolderWithHandles: vi.fn(),
    addDroppedLocalFiles: vi.fn(),
    allowLocalFileDrop: vi.fn(),
    ...overrides,
  };
}

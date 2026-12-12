import { expect, it } from "vitest";

import { uniqueTemplateCopyName } from "./cloud-save-helpers";
import { uniqueWorkspaceName } from "./workspace-name-helpers";

const name = "12345678901234567890123456789012";

it("keeps an incrementing suffix when copying a full-length layout name", () => {
  const tabs = [
    { id: "original", name },
    { id: "other", name: "123456789012345678901234567890 2" },
  ];
  expect(uniqueWorkspaceName(name, tabs, {})).toBe(
    "123456789012345678901234567890 3",
  );
});

it("reserves space for the template copy suffix at the name limit", () => {
  const template = {
    id: "original",
    name,
    layers: [],
    activeLayerId: "layer",
    slots: [],
    globalTimerSeconds: 10,
    updatedAt: "2026-05-01T00:00:00.000Z",
  };
  expect(uniqueTemplateCopyName(name, { original: template })).toBe(
    "1234567890123456789012345 copy 1",
  );
});

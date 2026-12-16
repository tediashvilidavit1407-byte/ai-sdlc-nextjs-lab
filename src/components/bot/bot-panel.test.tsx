import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/app/[lang]/dictionaries/en";
import BotPanel from "./bot-panel";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const answer = {
  text: "No exact answer.",
  links: [
    { href: "/en/contact", label: "Contact form" },
    { href: "https://evil.example", label: "Bad" },
  ],
  quickReplies: [{ id: "programs", label: "Programs" }],
  route: "handoff",
};

function setup() {
  const onClose = vi.fn();
  render(<BotPanel id="bot" lang="en" t={en.bot} onClose={onClose} />);
  return onClose;
}

describe("BotPanel", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    sessionStorage.clear();
    push.mockReset();
  });

  it("is a non-modal labelled dialog with a live message list, and focuses the input", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: en.bot.title });
    expect(dialog).toHaveAttribute("aria-modal", "false");
    expect(screen.getByRole("log")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByLabelText(en.bot.placeholder)).toHaveFocus();
    expect(screen.getByLabelText(en.bot.placeholder)).toHaveAttribute("maxlength", "300");
  });

  it("closes on Escape", () => {
    const onClose = setup();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("sends a question, renders text and same-site links only, and hands off via sessionStorage", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => answer,
    });
    vi.stubGlobal("fetch", fetchMock);
    setup();
    fireEvent.change(screen.getByLabelText(en.bot.placeholder), {
      target: { value: "weather <b>today</b>" },
    });
    fireEvent.submit(screen.getByLabelText(en.bot.placeholder).closest("form")!);
    await screen.findByText("No exact answer.");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      locale: "en",
      message: "weather <b>today</b>",
    });
    expect(screen.getByText("weather <b>today</b>")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact form" })).toHaveAttribute(
      "href",
      "/en/contact",
    );
    expect(screen.queryByRole("link", { name: "Bad" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: en.bot.handoffButton }));
    expect(sessionStorage.getItem("bot:handoff")).toBe("weather <b>today</b>");
    expect(push).toHaveBeenCalledWith("/en/contact");
  });

  it("shows an error state when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    setup();
    fireEvent.click(screen.getByRole("button", { name: en.bot.quick.programs }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(en.bot.error));
  });
});

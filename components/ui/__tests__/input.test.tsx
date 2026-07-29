import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Input } from "@/components/ui/input";

describe("Input", () => {
  it("renders a label associated with the input via htmlFor/id", () => {
    render(<Input id="hours" label="Hours" />);
    const input = screen.getByLabelText("Hours");
    expect(input).toBeInTheDocument();
  });

  it("does not render a label element when none is given", () => {
    render(<Input placeholder="Hours" />);
    expect(screen.queryByText("Hours")).not.toBeInTheDocument();
  });

  it("shows an error message when provided", () => {
    render(<Input id="hours" label="Hours" error="Hours are required" />);
    expect(screen.getByText("Hours are required")).toBeInTheDocument();
  });

  it("lets the user type into the field", async () => {
    const user = userEvent.setup();
    render(<Input id="desc" label="Description" />);
    const input = screen.getByLabelText("Description");

    await user.type(input, "Fixed a bug");

    expect(input).toHaveValue("Fixed a bug");
  });

  it("applies error styling classes when error is set", () => {
    render(<Input id="hours" error="Required" />);
    expect(screen.getByDisplayValue("")).toHaveClass(
      "border-[var(--color-error)]"
    );
  });
});

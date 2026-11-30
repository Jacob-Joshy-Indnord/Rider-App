import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignInForm } from "./sign-in-form";
import type { SignInState } from "./state";

describe("SignInForm", () => {
  it("has labelled email and password fields", () => {
    render(<SignInForm action={vi.fn()} />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "username");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("submits the credentials and the return path", async () => {
    const action = vi.fn(async (_previous: SignInState, _formData: FormData): Promise<SignInState> => ({ status: "idle" }));
    render(<SignInForm action={action} next="/departures/dep-4/manifest" />);

    await userEvent.type(screen.getByLabelText("Email"), "dispatcher@indnord.example");
    await userEvent.type(screen.getByLabelText("Password"), "dispatch");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(action).toHaveBeenCalledTimes(1);
    const formData = action.mock.calls[0][1];
    expect(formData.get("email")).toBe("dispatcher@indnord.example");
    expect(formData.get("password")).toBe("dispatch");
    expect(formData.get("next")).toBe("/departures/dep-4/manifest");
  });

  it("shows an access-denied alert for a non-dispatcher", async () => {
    const action = async (): Promise<SignInState> => ({
      status: "access-denied",
      message: "The admin console is only available to users with the dispatcher role.",
      email: "rider@indnord.example",
    });
    render(<SignInForm action={action} />);

    await userEvent.type(screen.getByLabelText("Email"), "rider@indnord.example");
    await userEvent.type(screen.getByLabelText("Password"), "ride");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Access denied");
    expect(alert).toHaveTextContent("only available to users with the dispatcher role");
  });

  it("flags the fields when credentials are wrong", async () => {
    const action = async (): Promise<SignInState> => ({
      status: "error",
      reason: "invalid-credentials",
      message: "Incorrect email or password.",
      email: "dispatcher@indnord.example",
    });
    render(<SignInForm action={action} />);
    await userEvent.type(screen.getByLabelText("Email"), "dispatcher@indnord.example");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    // The email survives React's post-action form reset; the password does not.
    expect(screen.getByLabelText("Email")).toHaveValue("dispatcher@indnord.example");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });
});

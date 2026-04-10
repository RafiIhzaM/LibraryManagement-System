import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound from "@/app/not-found";

describe("NotFound page", () => {
  it("renders the 404 heading", () => {
    render(<NotFound />);
    expect(screen.getByText("404")).toBeInTheDocument();
  });

  it("renders the message in Indonesian", () => {
    render(<NotFound />);
    expect(screen.getByText("Halaman Tidak Ditemukan")).toBeInTheDocument();
  });

  it("has a link back to the homepage", () => {
    render(<NotFound />);
    const link = screen.getByRole("link", { name: /kembali ke beranda/i });
    expect(link).toHaveAttribute("href", "/");
  });
});

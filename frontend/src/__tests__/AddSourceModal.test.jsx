/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import AddSourceModal from "../components/AddSourceModal";

describe("AddSourceModal Component", () => {
  it("renders modal content and triggers callbacks", async () => {
    const mockSelectFolder = jest.fn();
    const mockClose = jest.fn();
    // Mock the directory picker API used by the component
    window.showDirectoryPicker = jest.fn().mockResolvedValue({ name: "picked" });

    render(
      <AddSourceModal onSelectFolder={mockSelectFolder} onClose={mockClose} />
    );

  // Verify modal header renders (match actual component text)
  expect(screen.getByRole('heading', { name: /Select a Folder/i })).toBeInTheDocument();

    // Mock click on Cancel
    fireEvent.click(screen.getByText(/Cancel/i));
    expect(mockClose).toHaveBeenCalled();

    // Simulate selecting a folder via the Allow Access button
    fireEvent.click(screen.getByText(/Allow Access/i));
    // showDirectoryPicker resolves and component calls onSelectFolder
    await Promise.resolve();
    expect(mockSelectFolder).toHaveBeenCalledTimes(1);
  });
});

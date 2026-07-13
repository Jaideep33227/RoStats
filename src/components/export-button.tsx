"use client";
import * as React from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Download, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toCsv } from "@/lib/utils";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** CSV + JSON export for any array of flat rows. */
export function ExportButton<T extends Record<string, unknown>>({
  rows,
  filename = "rostats-export",
}: {
  rows: T[];
  filename?: string;
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <Button variant="outline" size="sm">
          <Download /> Export <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[10rem] overflow-hidden rounded-lg border border-border bg-card p-1 shadow-xl"
        >
          <Dropdown.Item
            className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:bg-accent"
            onSelect={() => download(`${filename}.csv`, toCsv(rows), "text/csv")}
          >
            Download CSV
          </Dropdown.Item>
          <Dropdown.Item
            className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:bg-accent"
            onSelect={() =>
              download(`${filename}.json`, JSON.stringify(rows, null, 2), "application/json")
            }
          >
            Download JSON
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

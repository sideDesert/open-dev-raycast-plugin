import { readdir } from "node:fs/promises";
import os from "os";
import { join } from "node:path";
import { ActionPanel, Action, Icon, List, open } from "@raycast/api";
import { useEffect, useState } from "react";

const BASE_DEV_FOLDER = "dev";

type DirItem = {
  id: string;
  title: string;
};

async function getDirs(relPath: string): Promise<DirItem[]> {
  const fullPath = join(os.homedir(), BASE_DEV_FOLDER, relPath);
  const entries = await readdir(fullPath, { withFileTypes: true });

  return entries
    .filter((e) => e.isDirectory())
    .map((e) => ({
      id: e.name,
      title: e.name,
    }));
}

export default function Command() {
  const [path, setPath] = useState<string[]>([]);
  const [items, setItems] = useState<DirItem[]>([]);
  const [searchText, setSearchText] = useState("");

  const relPath = path.join("/");
  const fullPath = join(os.homedir(), BASE_DEV_FOLDER, relPath);

  useEffect(() => {
    (async () => {
      try {
        setItems(await getDirs(relPath));
      } catch {
        setItems([]);
      }
    })();

    setSearchText(""); // reset search on navigation
  }, [relPath]);

  function openFolder(name: string) {
    setPath((p) => [...p, name]);
  }

  function goBack() {
    setPath((p) => p.slice(0, -1));
  }

  const breadcrumb = path.length === 0 ? "~/dev" : `~/dev / ${path.join(" / ")}`;
  const currentDir = path.length === 0 ? "dev" : path[path.length - 1];

  const filteredItems = items.filter((item) => item.title.toLowerCase().includes(searchText.toLowerCase()));

  return (
    <List
      navigationTitle={breadcrumb}
      searchBarPlaceholder={`Search in ${breadcrumb}`}
      searchText={searchText}
      onSearchTextChange={setSearchText}
    >
      <List.Section title={currentDir}>
        {filteredItems.map((item) => {
          const itemPath = join(fullPath, item.title);

          return (
            <List.Item
              key={item.id}
              title={item.title}
              icon={Icon.Folder}
              actions={
                <ActionPanel>
                  {/* ENTER → Open in Zed (default) */}
                  <Action.Open title="Open in Zed" target={itemPath} application="Zed" />

                  {/* CTRL + ENTER → Enter Folder */}
                  <Action
                    title="Enter Folder"
                    shortcut={{ modifiers: ["ctrl"], key: "enter" }}
                    onAction={() => openFolder(item.title)}
                  />

                  <ActionPanel.Section title="Open In">
                    <Action.Open
                      title="Open in Cursor"
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                      target={itemPath}
                      application="Cursor"
                    />

                    <Action
                      title="Open in Neovim (Ghostty)"
                      shortcut={{ modifiers: ["cmd"], key: "n" }}
                      onAction={() => open(`nvim "${itemPath}"`, "com.mitchellh.ghostty")}
                    />
                  </ActionPanel.Section>
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>

      {path.length > 0 && (
        <List.Item
          key="back"
          title=".."
          icon={Icon.ArrowLeft}
          actions={
            <ActionPanel>
              <Action title="Go Back" onAction={goBack} shortcut={{ modifiers: [], key: "arrowLeft" }} />

              {/* BACKSPACE → go back ONLY when search is empty */}
              {searchText === "" && (
                <Action title="Go Back" onAction={goBack} shortcut={{ modifiers: [], key: "backspace" }} />
              )}
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}

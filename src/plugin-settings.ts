export class PluginSettings {
  /**
   * Keys no access key may take, such as `fevwh` for the menu bar a native window frame shows.
   */
  public reservedKeys = '';

  /**
   * Whether releasing `Alt` with no letter, after the hints showed, still moves the focus to the menu bar a native
   * window frame shows, as Windows does.
   */
  public shouldAltOpenMenuBar = false;

  /**
   * Whether access keys reach the items of an open menu.
   */
  public shouldEnableInMenus = true;

  /**
   * Whether access keys reach the controls of an open modal, Settings included.
   */
  public shouldEnableInModals = true;

  /**
   * Whether access keys reach the controls of the focused pane, sidebar or popover. A hotkey on the same keys wins.
   */
  public shouldEnableInWorkspace = true;

  /**
   * Whether each control shows its key while the access-key modifier is held.
   */
  public shouldShowHints = true;
}

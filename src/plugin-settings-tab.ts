import type { SettingDefinitionItem } from 'obsidian';

import { PluginSettingsTabBase } from '@mnaoumov/obsidian-lib/plugin/plugin-settings-tab';

import type { PluginSettings } from './plugin-settings.ts';

type BooleanSettingName = 'shouldAltOpenMenuBar' | 'shouldEnableInMenus' | 'shouldEnableInModals' | 'shouldEnableInWorkspace' | 'shouldShowHints';

/**
 * The settings tab is declarative: return one definition per row from `getSettingDefinitionItems()` and
 * Obsidian renders them. `bind` wires a component to a settings property in both directions, so there is
 * no read/write plumbing to maintain.
 */
export class PluginSettingsTab extends PluginSettingsTabBase<PluginSettings> {
  protected override getSettingDefinitionItems(): SettingDefinitionItem[] {
    return [
      this.toggleSetting('Modals', 'Access keys reach the controls of an open modal, Settings included.', 'shouldEnableInModals'),
      this.toggleSetting('Menus', 'Access keys reach the items of an open menu.', 'shouldEnableInMenus'),
      this.toggleSetting(
        'Workspace',
        'Access keys reach the controls of the focused pane, sidebar or popover. A hotkey on the same keys always wins.',
        'shouldEnableInWorkspace'
      ),
      this.toggleSetting('Show hints', 'Show each control\'s key while Alt (Ctrl+Option on macOS) is held.', 'shouldShowHints'),
      this.settingEx({
        desc: 'Letters and digits no access key may take. With the native window frame, enter fevwh to keep the menu bar\'s keys.',
        name: 'Reserved keys',
        render: (setting) => {
          setting.addText((text) => {
            this.bind({ propertyName: 'reservedKeys', valueComponent: text });
          });
        }
      }),
      this.toggleSetting(
        'Alt alone opens the menu bar',
        'With the native window frame, releasing Alt with no letter after the hints showed moves to the menu bar, as Windows does. Off, a look at the hints leaves the focus where it was.',
        'shouldAltOpenMenuBar'
      )
    ];
  }

  private toggleSetting(name: string, desc: string, propertyName: BooleanSettingName): SettingDefinitionItem {
    return this.settingEx({
      desc,
      name,
      render: (setting) => {
        setting.addToggle((toggle) => {
          this.bind({ propertyName, valueComponent: toggle });
        });
      }
    });
  }
}

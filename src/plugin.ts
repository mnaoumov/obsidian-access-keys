import { OpenDemoVaultCommandHandler } from '@mnaoumov/obsidian-lib/command-handlers/open-demo-vault-command-handler';
import { PluginSettingsTabComponent } from '@mnaoumov/obsidian-lib/components/plugin-settings-tab-component';
import { PluginDataHandler } from '@mnaoumov/obsidian-lib/data-handler';
import { PluginBase } from '@mnaoumov/obsidian-lib/plugin/plugin';
import { PluginEventSourceImpl } from '@mnaoumov/obsidian-lib/plugin/plugin-event-source';
import { Platform } from 'obsidian';

import type { PluginSettings } from './plugin-settings.ts';

import { AccessKeysComponent } from './access-keys/access-keys-component.ts';
import {
  isElementInView,
  isElementSeen
} from './access-keys/visibility.ts';
import { PluginSettingsComponent } from './plugin-settings-component.ts';
import { PluginSettingsTab } from './plugin-settings-tab.ts';

export class Plugin extends PluginBase {
  protected override getGitHubRepo(): string {
    return 'mnaoumov/obsidian-access-keys';
  }

  protected override async onloadImpl(): Promise<void> {
    const pluginSettingsComponent = this.addChild(
      new PluginSettingsComponent({
        dataHandler: new PluginDataHandler(this),
        pluginEventSource: new PluginEventSourceImpl(this)
      })
    );
    this.pluginSettingsComponent = pluginSettingsComponent;

    this.addChild(
      new PluginSettingsTabComponent({
        commandHandlerComponent: this.commandHandlerComponent,
        gitHubRepo: 'mnaoumov/obsidian-access-keys',
        plugin: this,
        pluginSettingsTab: new PluginSettingsTab({
          plugin: this,
          pluginSettingsComponent
        })
      })
    );

    this.addChild(
      new AccessKeysComponent({
        app: this.app,
        getSettings: (): PluginSettings => pluginSettingsComponent.settings,
        isInView: isElementInView,
        isMacOS: Platform.isMacOS,
        isVisible: (element): boolean => element.isShown() && isElementSeen(element),
        showNotice: (message): void => {
          this.pluginNoticeComponent.showNotice(message);
        }
      })
    );

    await this.commandHandlerComponent.registerCommandHandlers(() => [
      // `OpenDemoVaultCommandHandler` downloads the `<plugin-id>-demo-vault.zip` attached to the GitHub release and
      // Opens it as a vault in a new window.
      new OpenDemoVaultCommandHandler({
        app: this.app,
        pluginId: this.manifest.id,
        pluginNoticeComponent: this.pluginNoticeComponent,
        pluginVersion: this.manifest.version
      })
    ]);
  }
}

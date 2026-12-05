// AI Usage: token usage per model in the top bar, read from Claude Code's local logs by ai-usage.py.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const REFRESH_SECONDS = 60;
const BAR_WIDTH = 276;
const PERIODS = [
    ['today', 'Today'],
    ['week', '7 days'],
    ['month', 'Month'],
    ['all', 'All time'],
];

function formatTokens(n) {
    for (const [size, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
        if (n >= size) {
            const value = n / size;
            return `${value >= 100 ? value.toFixed(0) : value.toFixed(1)}${unit}`;
        }
    }
    return String(n);
}

function vbox(styleClass) {
    return new St.BoxLayout({style_class: styleClass, orientation: Clutter.Orientation.VERTICAL, x_expand: true});
}

const Indicator = GObject.registerClass(
class AiUsageIndicator extends PanelMenu.Button {
    _init(extension) {
        super._init(0.5, 'AI Usage');
        this._script = GLib.build_filenamev([extension.path, 'ai-usage.py']);
        this._period = 'today';
        this._data = null;
        this._running = false;
        this._cancellable = new Gio.Cancellable();

        const panelBox = new St.BoxLayout({style_class: 'ai-usage-panel'});
        panelBox.add_child(new St.Icon({
            gicon: Gio.icon_new_for_string(GLib.build_filenamev([extension.path, 'sparkle-symbolic.svg'])),
            style_class: 'system-status-icon',
        }));
        this._panelLabel = new St.Label({text: '…', style_class: 'ai-usage-panel-label', y_align: Clutter.ActorAlign.CENTER});
        panelBox.add_child(this._panelLabel);
        this.add_child(panelBox);

        this._content = vbox('ai-usage-content');
        const item = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false});
        item.add_child(this._content);
        this.menu.addMenuItem(item);

        this.menu.connect('open-state-changed', (_menu, open) => {
            if (open)
                this._refresh();
        });
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, REFRESH_SECONDS, () => {
            this._refresh();
            return GLib.SOURCE_CONTINUE;
        });

        this._render();
        this._refresh();
    }

    _refresh() {
        if (this._running)
            return;
        this._running = true;
        let proc;
        try {
            proc = Gio.Subprocess.new(['python3', '-I', this._script, '--compact'],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
        } catch (e) {
            this._running = false;
            console.error(`AI Usage: cannot start ${this._script}: ${e.message}`);
            return;
        }
        proc.communicate_utf8_async(null, this._cancellable, (p, res) => {
            this._running = false;
            try {
                const [, stdout] = p.communicate_utf8_finish(res);
                this._data = JSON.parse(stdout);
                this._render();
            } catch (e) {
                if (e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    return;
                this._panelLabel.text = '—';
                console.error(`AI Usage: ${e.message}`);
            }
        });
    }

    _render() {
        this._content.destroy_all_children();

        const header = new St.BoxLayout({style_class: 'ai-usage-header', x_expand: true});
        header.add_child(new St.Label({text: 'AI usage', style_class: 'ai-usage-title', x_expand: true}));
        if (this._data) {
            const updated = GLib.DateTime.new_from_iso8601(this._data.updated, null);
            header.add_child(new St.Label({
                text: updated ? `updated ${updated.to_local().format('%H:%M')}` : '',
                style_class: 'ai-usage-updated', y_align: Clutter.ActorAlign.CENTER,
            }));
        }
        this._content.add_child(header);

        const tabs = new St.BoxLayout({style_class: 'ai-usage-tabs'});
        for (const [key, name] of PERIODS) {
            const tab = new St.Button({label: name, style_class: 'ai-usage-tab', can_focus: true});
            if (key === this._period)
                tab.add_style_class_name('active');
            tab.connect('clicked', () => {
                this._period = key;
                this._render();
            });
            tabs.add_child(tab);
        }
        this._content.add_child(tabs);

        if (!this._data) {
            this._content.add_child(new St.Label({text: 'Reading usage…', style_class: 'ai-usage-empty'}));
            return;
        }

        this._panelLabel.text = formatTokens(this._data.periods.today.total.tokens);

        const period = this._data.periods[this._period];
        const total = vbox('');
        total.add_child(new St.Label({text: formatTokens(period.total.tokens), style_class: 'ai-usage-total'}));
        total.add_child(new St.Label({
            text: `tokens · ${period.replies} replies · ${formatTokens(period.total.output)} written`,
            style_class: 'ai-usage-total-caption',
        }));
        this._content.add_child(total);

        const models = Object.entries(period.models);
        if (models.length === 0)
            this._content.add_child(new St.Label({text: 'No usage in this period.', style_class: 'ai-usage-empty'}));

        const top = models.length ? models[0][1].tokens : 0;
        for (const [name, m] of models) {
            const card = vbox('ai-usage-model');

            const row = new St.BoxLayout({style_class: 'ai-usage-model-row', x_expand: true});
            row.add_child(new St.Label({text: name, style_class: 'ai-usage-model-name', x_expand: true}));
            const share = period.total.tokens ? Math.round(100 * m.tokens / period.total.tokens) : 0;
            row.add_child(new St.Label({text: `${formatTokens(m.tokens)} · ${share}%`, style_class: 'ai-usage-model-tokens'}));
            card.add_child(row);

            const track = new St.Widget({style_class: 'ai-usage-bar-track', width: BAR_WIDTH});
            const width = top ? Math.max(4, Math.round(BAR_WIDTH * m.tokens / top)) : 0;
            track.add_child(new St.Widget({style_class: 'ai-usage-bar', width}));
            card.add_child(track);

            card.add_child(new St.Label({
                text: `${m.replies} replies · in ${formatTokens(m.input)} · out ${formatTokens(m.output)}`,
                style_class: 'ai-usage-detail',
            }));
            card.add_child(new St.Label({
                text: `cache: write ${formatTokens(m.cache_write)} · read ${formatTokens(m.cache_read)}`,
                style_class: 'ai-usage-detail',
            }));
            this._content.add_child(card);
        }

        this._content.add_child(new St.Label({text: 'Source: Claude Code logs (~/.claude/projects)', style_class: 'ai-usage-source'}));
    }

    destroy() {
        this._cancellable.cancel();
        if (this._timer) {
            GLib.source_remove(this._timer);
            this._timer = 0;
        }
        super.destroy();
    }
});

export default class AiUsageExtension extends Extension {
    enable() {
        this._indicator = new Indicator(this);
        Main.panel.addToStatusArea(this.uuid, this._indicator, 0, 'right');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}

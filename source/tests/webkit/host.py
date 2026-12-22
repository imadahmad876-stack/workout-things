#!/usr/bin/python3.12 -I
# A bare window around Safari's engine that keeps its storage on disk between runs, which the stock test browser refuses to do.
import os, sys, gi
gi.require_version('Gdk', '3.0'); gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import Gdk, GLib, Gtk, WebKit2
base = os.environ['WK_DATA']
data = WebKit2.WebsiteDataManager(base_data_directory=base + '/data', base_cache_directory=base + '/cache')
ctx = WebKit2.WebContext.new_with_website_data_manager(data); ctx.set_automation_allowed(True); ctx.set_preferred_languages([os.environ.get('WK_LANG', 'en-US')])
def started(_ctx, session):
    info = WebKit2.ApplicationInfo(); info.set_name('MiniBrowser'); info.set_version(WebKit2.get_major_version(), WebKit2.get_minor_version(), WebKit2.get_micro_version()); session.set_application_info(info)
    def make(_s, *a):
        view = WebKit2.WebView(web_context=ctx, is_controlled_by_automation=True); s = view.get_settings(); s.set_enable_webgl(True)
        win = Gtk.Window(); win.set_decorated(False); win.set_default_size(int(os.environ.get('WK_W', 393)), int(os.environ.get('WK_H', 852))); win.add(view); win.connect('destroy', Gtk.main_quit); win.show_all(); win.present(); win.get_window().focus(Gdk.CURRENT_TIME); view.grab_focus(); return view
    session.connect('create-web-view', make)
    session.connect('will-close', lambda *_: GLib.timeout_add(150, Gtk.main_quit)) # let it finish writing to disk first
ctx.connect('automation-started', started)
Gtk.main()

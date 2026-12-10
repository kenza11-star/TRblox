#!/usr/bin/env python3
"""Apply the auditable TRblox native overlay to the exact upstream checkout."""
from pathlib import Path
import subprocess
import sys

PIN = "6ec905d8e050e1d2f02586ad6c4145d052cee9b2"
PACKAGE = "com.trblox.studio"
root = Path(sys.argv[1]).resolve()
overlay = Path(__file__).resolve().parent.parent / "native" / "overlay"
if subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip() != PIN:
    raise SystemExit("Wrong Rustudio revision")
def replace(path, old, new):
    p = root / path
    text = p.read_text()
    if text.count(old) != 1:
        raise SystemExit(f"Expected exactly one patch anchor in {path}: {old[:80]}")
    p.write_text(text.replace(old, new))
def append(path, content):
    p = root / path
    p.write_text(p.read_text() + content)
manifest = "tools/android/AndroidManifest.xml"
replace(manifest, 'package="io.github.rippelz.rustudio"', f'package="{PACKAGE}"')
p = root / manifest
s = p.read_text()
assert s.count('android:label="Rustudio"') == 2
p.write_text(s.replace('android:label="Rustudio"', 'android:label="TRblox Studio"'))
replace(manifest, 'android:allowBackup="true"', 'android:allowBackup="false"')
replace(manifest, '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n', '')
replace("src/update.rs", 'let off = cfg!(target_os = "ios") || !rustudio_core::rustudio_settings::update_check();', 'let off = cfg!(any(target_os = "ios", target_os = "android")) || !rustudio_core::rustudio_settings::update_check();')
replace("src/update.rs", 'pub fn check_now(&mut self) {\n        if cfg!(target_os = "ios") {', 'pub fn check_now(&mut self) {\n        if cfg!(any(target_os = "ios", target_os = "android")) {')
# Android components keep their Java/JNI class names; only the installed application ID changes.
replace("tools/android/java/io/github/rippelz/rustudio/RustudioActivity.java", '"io.github.rippelz.rustudio.ACTION_INSTALL_STATUS"', '"com.trblox.studio.ACTION_INSTALL_STATUS"')
replace("tools/android/java/io/github/rippelz/rustudio/KeepAliveService.java", '"io.github.rippelz.rustudio.ACTION_STOP_KEEPALIVE"', '"com.trblox.studio.ACTION_STOP_KEEPALIVE"')
append("src/lib.rs", '\n#[cfg(target_os = "android")]\nmod trblox_cloud;\n')
replace("src/app.rs", 'pub struct RustudioApp {\n', 'pub struct RustudioApp {\n    #[cfg(target_os = "android")]\n    trblox_cloud: crate::trblox_cloud::CloudPanel,\n')
replace("src/app.rs", '        RustudioApp {\n            watchdog:', '        RustudioApp {\n            #[cfg(target_os = "android")]\n            trblox_cloud: Default::default(),\n            watchdog:')
replace("src/app.rs", '        // Files opened from Finder (double-click, Open With, the Dock icon).', '''        #[cfg(target_os = "android")]
        {
            let can_open = ed.game.play.is_none() && !ed.cloud_upload_pending()
                && !ed.live_session_open()
                && (ed.start.visible || ed.leave_check() == crate::cloud_ui::live_status::Leave::Free);
            if let Some((name, bytes)) = self.trblox_cloud.show(&ctx, can_open) {
                match Document::from_place_bytes(&bytes, name.clone()) {
                    Ok(doc) => { ed.set_document(doc); ed.info(format!("Opened TRblox cloud copy: {name}")); }
                    Err(_) => ed.error("TRblox cloud place could not be decoded"),
                }
            }
        }
        // Files opened from Finder (double-click, Open With, the Dock icon).''')
replace("src/mobile_ui.rs", '                                        section_hdr(ui, "SAVE & PUBLISH");', '''                                        #[cfg(target_os = "android")]
                                        if menu_tile(ui, inner_w, th, "cloud-download", "TRblox Cloud Projects") {
                                            ctx.data_mut(|d| d.insert_temp(egui::Id::new("trblox_cloud_open"), true));
                                            close = true;
                                        }
                                        section_hdr(ui, "SAVE & PUBLISH");''')
(root / "src/trblox_cloud.rs").write_text((overlay / "trblox_cloud.rs").read_text())
print("TRblox Android overlay applied; upstream copyright and notices retained.")

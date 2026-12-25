# Manual Testing Checklist

Automated unit tests cover color math, schema validation, compatibility logic, backup/restore, and the Photoshop `UIColors.txt` fixture patcher.

The following require manual verification inside live Adobe apps (**NOT TESTED automatically**):

- [ ] Launch desktop app and verify detected versions for Photoshop, Premiere Pro, After Effects.
- [ ] Load `uxp-panels/photoshop` in Adobe UXP Developer Tool and confirm live theme sync.
- [ ] Load `uxp-panels/premiere-pro` in Adobe UXP Developer Tool and confirm live theme sync.
- [ ] Run exported Photoshop `.jsx` native theme script and confirm brightness switches cleanly.
- [ ] *(Optional, requires Admin)* Close Photoshop, enable Experimental Adapters in Settings, apply `UIColors.txt`, restart Photoshop, then restore backup and confirm original checksum.
- [ ] Test `uxp-panels/after-effects` on After Effects (Beta) 27.1+ when available.

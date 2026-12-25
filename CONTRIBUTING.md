# Contributing to Adobe Theme Studio

Thank you for contributing!

## Guidelines
1. Fork the repository and create a feature branch.
2. Keep changes scoped and well-typed.
3. Never add code that patches Adobe binaries, injects DLLs, modifies process memory, or bypasses licensing.
4. Always preserve unknown keys when writing preference or configuration files, and always create backups first.
5. Run checks before opening a Pull Request:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
6. Mark untested Adobe versions explicitly as `not_tested`.

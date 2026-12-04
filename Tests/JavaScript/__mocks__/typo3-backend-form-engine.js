/*
 * SPDX-License-Identifier: GPL-3.0-or-later
 * SPDX-FileCopyrightText: Lufox Digital GmbH
 */

// Mock for @typo3/backend/form-engine.js
const FormEngine = {
    markFieldAsChanged: vi.fn(),
};

export default FormEngine;

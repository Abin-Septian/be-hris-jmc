'use strict';

const ApiError = require('../utils/ApiError');

/** Look up the permission row for a module from req.permissions. */
function permFor(req, moduleCode) {
  return (req.permissions || []).find((p) => p.module_code === moduleCode) || null;
}

/**
 * Guard a route by module + action.
 *   action: 'access' | 'create' | 'read' | 'update' | 'delete'
 * Read/update/delete require scope !== 'no'. The resolved scope ('all'/'own')
 * is exposed on req.scope so services can narrow queries to own-records.
 */
function requirePermission(moduleCode, action) {
  return (req, _res, next) => {
    const p = permFor(req, moduleCode);
    if (!p || !p.can_access) {
      return next(ApiError.forbidden(`Tidak memiliki akses ke modul ${moduleCode}`));
    }
    let allowed = false;
    let scope = 'all';
    switch (action) {
      case 'access':
        allowed = !!p.can_access;
        break;
      case 'create':
        allowed = !!p.can_create;
        break;
      case 'read':
        allowed = p.read_scope !== 'no';
        scope = p.read_scope;
        break;
      case 'update':
        allowed = p.update_scope !== 'no';
        scope = p.update_scope;
        break;
      case 'delete':
        allowed = p.delete_scope !== 'no';
        scope = p.delete_scope;
        break;
      default:
        allowed = false;
    }
    if (!allowed) {
      return next(ApiError.forbidden(`Tidak diizinkan melakukan aksi ${action} pada modul ${moduleCode}`));
    }
    req.scope = scope;
    next();
  };
}

module.exports = { requirePermission, permFor };

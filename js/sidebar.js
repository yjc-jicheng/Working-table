/* The API and the UI share the same list of pinnable pages. */
(function (root) {
  'use strict';
  const defaults = ['daily', 'projects', 'tasks', 'papers', 'calendar', 'resources', 'wall'];
  const optional = ['experiments', 'analyses', 'reviews', 'mailbox', 'nudges', 'protocols', 'members'];
  const ids = defaults.concat(optional);
  function valid(value) {
    return Array.isArray(value) && value.length <= ids.length &&
      new Set(value).size === value.length && value.every(id => ids.includes(id));
  }
  const sidebar = { defaults, ids, valid };
  if (typeof module === 'object' && module.exports) module.exports = sidebar;
  else root.LabSidebar = sidebar;
})(typeof window !== 'undefined' ? window : null);

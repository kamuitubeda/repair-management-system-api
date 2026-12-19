const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const requireAccess = require('../middlewares/requireAccess');
const auth = require('../controllers/authController');
const manage = require('../controllers/slaManagementController');
const validation = require('../controllers/slaValidationController');
const sla = require('../controllers/slaController');
const misc = require('../controllers/miscController');

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, message: 'OK', time: new Date().toISOString() }));

// Autentikasi
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.me);

// Semua endpoint di bawah ini wajib login
router.use(authenticate);

// ManageSLAService (hak akses dicek di dalam service -> 403)
router.post('/sla-management-process', manage.add);
router.put('/sla-management-process/:slaId', manage.update);
router.delete('/sla-management-process/:slaId', manage.remove);

// ValidateSLAService
router.post('/sla-validation', requireAccess('sla', 'view'), validation.validate);

// SLAService
router.get('/slas', requireAccess('sla', 'view'), sla.list);
router.get('/slas/codes/:code', requireAccess('sla', 'view'), sla.checkCode);
router.get('/slas/:slaId', requireAccess('sla', 'view'), sla.detail);
router.post('/slas', requireAccess('sla', 'create'), sla.create);
router.put('/slas/:slaId', requireAccess('sla', 'update'), sla.update);
router.delete('/slas/:slaId', requireAccess('sla', 'delete'), sla.remove);

// RepairReportService
router.get('/repair-reports', requireAccess('repair-report', 'view'), misc.reportsBySla);

// CodeGeneratorService
router.post('/codes', requireAccess('sla', 'create'), misc.generateCode);

// AuthorizationService
router.get('/access-rights/:userId', misc.verifyAccess);

// Lookup master data
router.get('/lookups/sla-options', requireAccess('sla', 'view'), misc.slaOptions);

module.exports = router;

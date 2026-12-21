import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import * as catalog from '../controllers/catalogController.js';
import * as content from '../controllers/contentController.js';
import * as enquiry from '../controllers/enquiryController.js';
import * as payment from '../controllers/paymentController.js';
import { requireAdmin } from '../middleware/auth.js';
import { authLimiter, formLimiter } from '../middleware/security.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

// ---------- Public ----------
router.get('/health', (_req, res) => res.json({ ok: true }));
router.get('/settings', content.getPublicSettings);
router.get('/home', content.homeData);
router.get('/testimonials', content.publicTestimonials);
router.get('/destinations', catalog.listDestinations);
router.get('/destinations/:slug', catalog.getDestination);
router.get('/packages', catalog.listPackages);
router.get('/packages/:slug', catalog.getPackage);

router.post('/enquiries/booking', formLimiter, enquiry.createBookingEnquiry);
router.post('/enquiries/custom', formLimiter, enquiry.createCustomTrip);
router.post('/enquiries/contact', formLimiter, enquiry.createContact);
router.post('/newsletter', formLimiter, content.subscribe);

router.get('/payments/config', payment.paymentConfig);
router.post('/payments/order', formLimiter, payment.createOrder);
router.post('/payments/verify', payment.verifyPayment);
router.post('/payments/failed', payment.markFailed);

// ---------- Admin auth ----------
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, auth.resetPassword);
router.get('/auth/me', requireAdmin, auth.me);
router.put('/auth/profile', requireAdmin, auth.updateProfile);
router.put('/auth/password', requireAdmin, auth.changePassword);

// ---------- Admin (everything below requires a valid admin token) ----------
const admin = Router();
admin.use(requireAdmin);

admin.get('/stats', enquiry.dashboardStats);

admin.get('/enquiries', enquiry.listEnquiries);
admin.get('/enquiries/:id', enquiry.getEnquiry);
admin.patch('/enquiries/:id', enquiry.updateEnquiry);
admin.delete('/enquiries/:id', enquiry.deleteEnquiry);

admin.get('/packages', catalog.adminListPackages);
admin.get('/packages/:id', catalog.packageAdmin.get);
admin.post('/packages', catalog.packageAdmin.create);
admin.put('/packages/:id', catalog.packageAdmin.update);
admin.patch('/packages/:id/toggle', catalog.togglePackage);
admin.post('/packages/:id/duplicate', catalog.duplicatePackage);
admin.delete('/packages/:id', catalog.packageAdmin.remove);

admin.get('/destinations', catalog.destinationAdmin.list);
admin.get('/destinations/:id', catalog.destinationAdmin.get);
admin.post('/destinations', catalog.destinationAdmin.create);
admin.put('/destinations/:id', catalog.destinationAdmin.update);
admin.delete('/destinations/:id', catalog.destinationAdmin.remove);

admin.get('/testimonials', content.testimonialAdmin.list);
admin.post('/testimonials', content.testimonialAdmin.create);
admin.put('/testimonials/:id', content.testimonialAdmin.update);
admin.delete('/testimonials/:id', content.testimonialAdmin.remove);

admin.get('/banners', content.bannerAdmin.list);
admin.post('/banners', content.bannerAdmin.create);
admin.put('/banners/:id', content.bannerAdmin.update);
admin.delete('/banners/:id', content.bannerAdmin.remove);

admin.get('/settings', content.getPublicSettings);
admin.put('/settings', content.updateSettings);

admin.get('/payments', payment.listPayments);
admin.patch('/payments/:id', payment.updatePaymentStatus);

admin.get('/subscribers', content.listSubscribers);
admin.get('/subscribers/export', content.exportSubscribers);
admin.delete('/subscribers/:id', content.deleteSubscriber);

admin.get('/uploads', content.listUploads);
admin.post('/uploads', uploadImage.array('images', 10), content.uploadFiles);
admin.delete('/uploads/:name', content.deleteUpload);

router.use('/admin', admin);

export default router;

import { Request, Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import crypto from 'crypto';

const db = getFirestore();

function sanitizeText(text: string): string {
  return text.replace(/<script[^>]*>.*?<\/script>/gi, '').replace(/<iframe[^>]*>.*?<\/iframe>/gi, '').trim();
}

function isCreatorRole(role: string): boolean {
  return ['tutor', 'teacher', 'creator', 'admin', 'super-admin'].includes(role);
}

const VALID_FILE_TYPES = ['pdf', 'epub', 'zip', 'png', 'jpg', 'jpeg', 'mp3', 'mp4', 'psd', 'ai', 'sketch', 'fig', 'xlsx', 'docx', 'pptx', 'csv'];
const MAX_TITLE = 200;
const MAX_DESC = 5000;

export class ProductController {

  // --- CRUD (Creator) ---

  create = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can create products' });

      const { title, description, price, currency, fileUrl, fileType, fileName, fileSizeBytes, coverImage, tags, category } = req.body;
      if (!title || !description || price == null || !fileUrl || !fileType) {
        return res.status(400).json({ error: 'title, description, price, fileUrl, fileType are required' });
      }
      if (typeof price !== 'number' || price < 0) return res.status(400).json({ error: 'price must be non-negative' });
      if (!VALID_FILE_TYPES.includes(fileType.toLowerCase())) {
        return res.status(400).json({ error: `Invalid file type. Allowed: ${VALID_FILE_TYPES.join(', ')}` });
      }

      const product = {
        creatorId: user.uid,
        creatorName: user.name || '',
        title: sanitizeText(title).substring(0, MAX_TITLE),
        description: sanitizeText(description).substring(0, MAX_DESC),
        price,
        currency: currency || 'INR',
        fileUrl,
        fileType: fileType.toLowerCase(),
        fileName: sanitizeText(fileName || 'file').substring(0, 200),
        fileSizeBytes: fileSizeBytes || 0,
        coverImage: coverImage || '',
        tags: Array.isArray(tags) ? tags.map((t: string) => sanitizeText(t).substring(0, 50)).slice(0, 10) : [],
        category: sanitizeText(category || 'other').substring(0, 50),
        downloadCount: 0,
        isActive: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await db.collection('digitalProducts').add(product);
      res.status(201).json({ id: docRef.id, ...product });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create product' }); }
  };

  update = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const allowed = ['title', 'description', 'price', 'currency', 'fileUrl', 'fileType', 'fileName', 'fileSizeBytes', 'coverImage', 'tags', 'category', 'isActive'];
      const updates: any = { updatedAt: Timestamp.now() };
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          if (key === 'title') updates[key] = sanitizeText(req.body[key]).substring(0, MAX_TITLE);
          else if (key === 'description') updates[key] = sanitizeText(req.body[key]).substring(0, MAX_DESC);
          else if (key === 'tags') updates[key] = Array.isArray(req.body[key]) ? req.body[key].map((t: string) => sanitizeText(t).substring(0, 50)).slice(0, 10) : [];
          else updates[key] = req.body[key];
        }
      }

      await db.collection('digitalProducts').doc(productId).update(updates);
      res.json({ id: productId, ...updates });
    } catch (e: any) { res.status(500).json({ error: 'Failed to update product' }); }
  };

  getOne = async (req: Request, res: Response) => {
    try {
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      const data = doc.data()!;
      // Don't expose fileUrl to non-purchasers
      const user = (req as any).user;
      const hasPurchased = user ? !(await db.collection('purchases').where('userId', '==', user.uid).where('productId', '==', productId).limit(1).get()).empty : false;
      if (!hasPurchased && data.creatorId !== user?.uid) {
        delete data.fileUrl;
      }
      res.json({ id: doc.id, ...data, purchased: hasPurchased });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get product' }); }
  };

  list = async (req: Request, res: Response) => {
    try {
      const { creatorId, category } = req.query;
      let query: any = db.collection('digitalProducts').where('isActive', '==', true);
      if (creatorId) query = query.where('creatorId', '==', creatorId);
      if (category) query = query.where('category', '==', category);
      query = query.orderBy('createdAt', 'desc').limit(50);
      const snap = await query.get();
      const products = snap.docs.map((d: any) => {
        const data = d.data();
        delete data.fileUrl; // Never expose in list
        return { id: d.id, ...data };
      });
      res.json(products);
    } catch (e: any) { res.status(500).json({ error: 'Failed to list products' }); }
  };

  myProducts = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('digitalProducts').where('creatorId', '==', user.uid).orderBy('createdAt', 'desc').get();
      res.json(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list products' }); }
  };
  // --- Purchase ---

  purchase = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      const product = doc.data()!;
      if (!product.isActive) return res.status(400).json({ error: 'Product is no longer available' });
      if (product.creatorId === user.uid) return res.status(400).json({ error: 'Cannot purchase your own product' });

      // Duplicate check
      const existing = await db.collection('purchases')
        .where('userId', '==', user.uid)
        .where('productId', '==', productId)
        .limit(1).get();
      if (!existing.empty) return res.status(409).json({ error: 'Already purchased', purchaseId: existing.docs[0].id });

      const isFree = product.price === 0;
      const purchase = {
        userId: user.uid,
        userName: user.name || '',
        productId,
        creatorId: product.creatorId,
        amount: product.price,
        currency: product.currency || 'INR',
        paymentStatus: isFree ? 'free' : 'paid', // mock: auto-paid
        downloadUrl: '',
        downloadCount: 0,
        purchasedAt: Timestamp.now(),
      };

      const purchaseRef = await db.collection('purchases').add(purchase);

      // Increment download count
      await db.collection('digitalProducts').doc(productId).update({
        downloadCount: FieldValue.increment(1),
      });

      res.status(201).json({ id: purchaseRef.id, ...purchase });
    } catch (e: any) { res.status(500).json({ error: 'Failed to purchase product' }); }
  };

  // --- Download (signed URL) ---

  download = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;

      // Check ownership: either creator or purchaser
      const productDoc = await db.collection('digitalProducts').doc(productId).get();
      if (!productDoc.exists) return res.status(404).json({ error: 'Product not found' });
      const product = productDoc.data()!;

      const isOwner = product.creatorId === user.uid;
      if (!isOwner) {
        const purchaseSnap = await db.collection('purchases')
          .where('userId', '==', user.uid)
          .where('productId', '==', productId)
          .limit(1).get();
        if (purchaseSnap.empty) return res.status(403).json({ error: 'You have not purchased this product' });

        // Increment user download count
        await purchaseSnap.docs[0].ref.update({ downloadCount: FieldValue.increment(1) });
      }

      // Generate signed URL (valid 1 hour)
      const fileUrl = product.fileUrl;
      if (!fileUrl) return res.status(404).json({ error: 'File not available' });

      try {
        const bucket = getStorage().bucket();
        // Extract path from gs:// or full URL
        let filePath = fileUrl;
        if (filePath.startsWith('gs://')) {
          filePath = filePath.replace(/^gs:\/\/[^/]+\//, '');
        } else if (filePath.includes('firebasestorage.googleapis.com')) {
          const url = new URL(filePath);
          filePath = decodeURIComponent(url.pathname.split('/o/')[1]?.split('?')[0] || '');
        }
        const file = bucket.file(filePath);
        const [signedUrl] = await file.getSignedUrl({
          action: 'read',
          expires: Date.now() + 60 * 60 * 1000, // 1 hour
        });
        res.json({ downloadUrl: signedUrl, fileName: product.fileName, fileType: product.fileType });
      } catch {
        // Fallback: return raw URL (dev mode)
        res.json({ downloadUrl: fileUrl, fileName: product.fileName, fileType: product.fileType });
      }
    } catch (e: any) { res.status(500).json({ error: 'Failed to generate download link' }); }
  };

  // --- My Purchases ---

  myPurchases = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('purchases')
        .where('userId', '==', user.uid)
        .orderBy('purchasedAt', 'desc').get();

      const purchases = await Promise.all(snap.docs.map(async (d: any) => {
        const data = d.data();
        const productDoc = await db.collection('digitalProducts').doc(data.productId).get();
        return {
          id: d.id,
          ...data,
          product: productDoc.exists ? { id: productDoc.id, title: productDoc.data()!.title, coverImage: productDoc.data()!.coverImage, fileType: productDoc.data()!.fileType } : null,
        };
      }));
      res.json(purchases);
    } catch (e: any) { res.status(500).json({ error: 'Failed to list purchases' }); }
  };

  // --- Creator Sales ---

  creatorSales = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can view sales' });

      const snap = await db.collection('purchases')
        .where('creatorId', '==', user.uid)
        .orderBy('purchasedAt', 'desc').get();

      const sales = await Promise.all(snap.docs.map(async (d: any) => {
        const data = d.data();
        const productDoc = await db.collection('digitalProducts').doc(data.productId).get();
        return {
          id: d.id,
          ...data,
          product: productDoc.exists ? { id: productDoc.id, title: productDoc.data()!.title } : null,
        };
      }));

      // Revenue summary
      const totalRevenue = sales.reduce((sum: number, s: any) => sum + (s.amount || 0), 0);
      const totalSales = sales.length;

      res.json({ totalRevenue, totalSales, currency: 'INR', sales });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get sales' }); }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      // Soft-delete
      await db.collection('digitalProducts').doc(productId).update({ isActive: false, updatedAt: Timestamp.now() });
      res.json({ message: 'Product deactivated' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to delete product' }); }
  };
}

export const productController = new ProductController();
  // --- Purchase ---

  purchase = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      const product = doc.data()!;
      if (!product.isActive) return res.status(400).json({ error: 'Product is no longer available' });
      if (product.creatorId === user.uid) return res.status(400).json({ error: 'Cannot purchase your own product' });

      // Duplicate check
      const existing = await db.collection('purchases')
        .where('userId', '==', user.uid)
        .where('productId', '==', productId)
        .limit(1).get();
      if (!existing.empty) return res.status(409).json({ error: 'Already purchased', purchaseId: existing.docs[0].id });

      const isFree = product.price === 0;
      const purchase = {
        userId: user.uid,
        userName: user.name || '',
        productId,
        creatorId: product.creatorId,
        amount: product.price,
        currency: product.currency || 'INR',
        paymentStatus: isFree ? 'free' : 'paid', // mock: auto-paid
        downloadUrl: '',
        downloadCount: 0,
        purchasedAt: Timestamp.now(),
      };

      const purchaseRef = await db.collection('purchases').add(purchase);

      // Increment download count
      await db.collection('digitalProducts').doc(productId).update({
        downloadCount: FieldValue.increment(1),
      });

      res.status(201).json({ id: purchaseRef.id, ...purchase });
    } catch (e: any) { res.status(500).json({ error: 'Failed to purchase product' }); }
  };

  // --- Download (signed URL) ---

  download = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;

      // Check ownership: either creator or purchaser
      const productDoc = await db.collection('digitalProducts').doc(productId).get();
      if (!productDoc.exists) return res.status(404).json({ error: 'Product not found' });
      const product = productDoc.data()!;

      const isOwner = product.creatorId === user.uid;
      if (!isOwner) {
        const purchaseSnap = await db.collection('purchases')
          .where('userId', '==', user.uid)
          .where('productId', '==', productId)
          .limit(1).get();
        if (purchaseSnap.empty) return res.status(403).json({ error: 'You have not purchased this product' });

        // Increment user download count
        await purchaseSnap.docs[0].ref.update({ downloadCount: FieldValue.increment(1) });
      }

      // Generate signed URL (valid 1 hour)
      const fileUrl = product.fileUrl;
      if (!fileUrl) return res.status(404).json({ error: 'File not available' });

      try {
        const bucket = getStorage().bucket();
        // Extract path from gs:// or full URL
        let filePath = fileUrl;
        if (filePath.startsWith('gs://')) {
          filePath = filePath.replace(/^gs:\/\/[^/]+\//, '');
        } else if (filePath.includes('firebasestorage.googleapis.com')) {
          const url = new URL(filePath);
          filePath = decodeURIComponent(url.pathname.split('/o/')[1]?.split('?')[0] || '');
        }
        const file = bucket.file(filePath);
        const [signedUrl] = await file.getSignedUrl({
          action: 'read',
          expires: Date.now() + 60 * 60 * 1000, // 1 hour
        });
        res.json({ downloadUrl: signedUrl, fileName: product.fileName, fileType: product.fileType });
      } catch {
        // Fallback: return raw URL (dev mode)
        res.json({ downloadUrl: fileUrl, fileName: product.fileName, fileType: product.fileType });
      }
    } catch (e: any) { res.status(500).json({ error: 'Failed to generate download link' }); }
  };

  // --- My Purchases ---

  myPurchases = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('purchases')
        .where('userId', '==', user.uid)
        .orderBy('purchasedAt', 'desc').get();

      const purchases = await Promise.all(snap.docs.map(async (d: any) => {
        const data = d.data();
        const productDoc = await db.collection('digitalProducts').doc(data.productId).get();
        return {
          id: d.id,
          ...data,
          product: productDoc.exists ? { id: productDoc.id, title: productDoc.data()!.title, coverImage: productDoc.data()!.coverImage, fileType: productDoc.data()!.fileType } : null,
        };
      }));
      res.json(purchases);
    } catch (e: any) { res.status(500).json({ error: 'Failed to list purchases' }); }
  };

  // --- Creator Sales ---

  creatorSales = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can view sales' });

      const snap = await db.collection('purchases')
        .where('creatorId', '==', user.uid)
        .orderBy('purchasedAt', 'desc').get();

      const sales = await Promise.all(snap.docs.map(async (d: any) => {
        const data = d.data();
        const productDoc = await db.collection('digitalProducts').doc(data.productId).get();
        return {
          id: d.id,
          ...data,
          product: productDoc.exists ? { id: productDoc.id, title: productDoc.data()!.title } : null,
        };
      }));

      // Revenue summary
      const totalRevenue = sales.reduce((sum: number, s: any) => sum + (s.amount || 0), 0);
      const totalSales = sales.length;

      res.json({ totalRevenue, totalSales, currency: 'INR', sales });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get sales' }); }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { productId } = req.params;
      const doc = await db.collection('digitalProducts').doc(productId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      // Soft-delete
      await db.collection('digitalProducts').doc(productId).update({ isActive: false, updatedAt: Timestamp.now() });
      res.json({ message: 'Product deactivated' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to delete product' }); }
  };
}

export const productController = new ProductController();
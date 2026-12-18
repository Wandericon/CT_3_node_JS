const express = require('express');
const { PrismaClient } = require('@prisma/client');
const Joi = require('joi');
const validate = require('../middleware/validate');

const router = express.Router();
const prisma = new PrismaClient();

const postSchema = Joi.object({
  title: Joi.string().required(),
  content: Joi.string().allow('', null).optional(),
  published: Joi.boolean().optional(),
  authorId: Joi.number().integer().required(),
  tags: Joi.array().items(Joi.string()).optional(),
});

const updatePostSchema = Joi.object({
  title: Joi.string().optional(),
  content: Joi.string().allow('', null).optional(),
  published: Joi.boolean().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
}).min(1);

router.get('/', async (req, res, next) => {
  try {
    const { search, published, authorId, page = 1, limit = 10 } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    if (search) {
      where.title = { contains: search };
    }
    if (published !== undefined) {
      where.published = published === 'true';
    }
    if (authorId) {
      where.authorId = parseInt(authorId);
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limitNum,
        include: { author: true, tags: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.count({ where }),
    ]);

    res.json({
      data: posts,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { author: true, tags: true },
    });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(postSchema), async (req, res, next) => {
  try {
    const { title, content, published, authorId, tags } = req.body;

    const post = await prisma.post.create({
      data: {
        title,
        content,
        published,
        authorId,
        tags: {
          connectOrCreate: tags ? tags.map((tagName) => ({
            where: { name: tagName },
            create: { name: tagName },
          })) : [],
        },
      },
      include: { tags: true },
    });

    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(updatePostSchema), async (req, res, next) => {
  try {
    const { title, content, published, tags } = req.body;

    const post = await prisma.post.update({
      where: { id: parseInt(req.params.id) },
      data: {
        title,
        content,
        published,
        ...(tags && {
          tags: {
            set: [],
            connectOrCreate: tags.map((tagName) => ({
              where: { name: tagName },
              create: { name: tagName },
            })),
          },
        }),
      },
      include: { tags: true },
    });

    res.json(post);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.post.delete({
      where: { id: parseInt(req.params.id) },
    });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;

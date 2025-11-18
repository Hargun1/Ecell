const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const AdCampaign = require('../models/AdCampaign');

const router = express.Router();

/**
 * @route   GET /api/ads/active
 * @desc    Get active ad campaigns
 * @access  Public (optional auth for targeting)
 */
router.get('/active', optionalAuth, asyncHandler(async (req, res) => {
  const { limit = 3 } = req.query;
  
  const campaigns = await AdCampaign.getActiveCampaigns(parseInt(limit));
  
  // Filter based on user role if authenticated
  let filteredCampaigns = campaigns;
  if (req.user && req.user.role === 'premium') {
    // Premium users might see different ads
    filteredCampaigns = campaigns.filter(c => 
      !c.targeting.userRoles.length || 
      c.targeting.userRoles.includes('premium')
    );
  }
  
  res.json({
    success: true,
    count: filteredCampaigns.length,
    campaigns: filteredCampaigns.map(c => ({
      id: c._id,
      title: c.title,
      description: c.description,
      modelProviderName: c.modelProviderName,
      link: c.link,
      imageUrl: c.imageUrl,
      priority: c.priority
    }))
  });
}));

/**
 * @route   POST /api/ads/:id/impression
 * @desc    Track ad impression
 * @access  Public
 */
router.post('/:id/impression', asyncHandler(async (req, res) => {
  const campaign = await AdCampaign.findById(req.params.id);
  
  if (!campaign || !campaign.isCurrentlyActive()) {
    return res.status(404).json({
      success: false,
      error: 'Campaign not found or inactive'
    });
  }
  
  await campaign.recordImpression();
  
  res.json({
    success: true,
    message: 'Impression recorded'
  });
}));

/**
 * @route   POST /api/ads/:id/click
 * @desc    Track ad click
 * @access  Public
 */
router.post('/:id/click', asyncHandler(async (req, res) => {
  const campaign = await AdCampaign.findById(req.params.id);
  
  if (!campaign || !campaign.isCurrentlyActive()) {
    return res.status(404).json({
      success: false,
      error: 'Campaign not found or inactive'
    });
  }
  
  await campaign.recordClick();
  
  res.json({
    success: true,
    message: 'Click recorded',
    redirectUrl: campaign.link
  });
}));

/**
 * @route   GET /api/ads/:id/performance
 * @desc    Get campaign performance (admin only in production)
 * @access  Public (should be protected in production)
 */
router.get('/:id/performance', asyncHandler(async (req, res) => {
  const campaign = await AdCampaign.findById(req.params.id);
  
  if (!campaign) {
    return res.status(404).json({
      success: false,
      error: 'Campaign not found'
    });
  }
  
  const performance = campaign.getPerformance();
  
  res.json({
    success: true,
    campaign: {
      id: campaign._id,
      title: campaign.title,
      modelProviderName: campaign.modelProviderName
    },
    performance
  });
}));

module.exports = router;

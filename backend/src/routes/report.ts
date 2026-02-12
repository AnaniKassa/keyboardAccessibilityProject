import { Router } from 'express';
import { generatePDFReport, generateHTMLReport, generateJSONReport } from '../services/reportGenerator';

const router = Router();

router.post('/pdf', async (req, res) => {
  try {
    const { navigationResult } = req.body;

    if (!navigationResult) {
      return res.status(400).json({ error: 'Navigation result is required' });
    }

    const pdfBuffer = await generatePDFReport(navigationResult);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="navigation-report-${Date.now()}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      error: 'Failed to generate PDF report',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/html', async (req, res) => {
  try {
    const { navigationResult } = req.body;

    if (!navigationResult) {
      return res.status(400).json({ error: 'Navigation result is required' });
    }

    const html = await generateHTMLReport(navigationResult);

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    console.error('HTML generation error:', error);
    res.status(500).json({
      error: 'Failed to generate HTML report',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/json', async (req, res) => {
  try {
    const { navigationResult } = req.body;

    if (!navigationResult) {
      return res.status(400).json({ error: 'Navigation result is required' });
    }

    const json = generateJSONReport(navigationResult);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="navigation-report-${Date.now()}.json"`);
    res.json(json);
  } catch (error) {
    console.error('JSON generation error:', error);
    res.status(500).json({
      error: 'Failed to generate JSON report',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export { router as reportRouter };



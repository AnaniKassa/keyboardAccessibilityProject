import { Router } from 'express';
import { NavigationTester } from '@navigation-tester/detection';

const router = Router();
const tester = new NavigationTester();

router.post('/url', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    let urlToTest = url;
    if (!urlToTest.startsWith('http://') && !urlToTest.startsWith('https://')) {
      urlToTest = `https://${urlToTest}`;
    }

    await tester.initialize();
    const result = await tester.testNavigation(urlToTest);
    await tester.close();

    res.json(result);
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({
      error: 'Failed to test navigation',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export { router as testRouter };



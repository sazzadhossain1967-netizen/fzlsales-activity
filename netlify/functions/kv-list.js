// Lists keys under a prefix (e.g. "record:2026-08-09:") so the admin
// dashboard can pull every rep's data for a given day.
//
// Drag-and-drop ("Netlify Drop") deploys don't get the automatic Blobs
// environment context that CLI/Git-linked deploys get, so we pass the
// site ID and an access token explicitly. Set BLOBS_TOKEN as an
// environment variable in Netlify (Project configuration -> Environment
// variables) using a Personal Access Token from your Netlify account.
const { getStore } = require('@netlify/blobs');

const SITE_ID = 'dd1256dc-858f-4b6e-b6dc-ba61c22cd6ca'; // fzlsales-activity

function store() {
  return getStore({
    name: 'fieldpunch',
    siteID: SITE_ID,
    token: process.env.BLOBS_TOKEN,
  });
}

exports.handler = async (event) => {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors, body: '' };
  }

  if (!process.env.BLOBS_TOKEN) {
    return {
      statusCode: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'BLOBS_TOKEN environment variable is not set in Netlify (Project configuration -> Environment variables).', keys: [] }),
    };
  }

  try {
    const s = store();
    const prefix = (event.queryStringParameters && event.queryStringParameters.prefix) || '';
    const { blobs } = await s.list({ prefix });
    const keys = blobs.map((b) => b.key);
    return {
      statusCode: 200,
      headers: { ...cors, 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: String((err && err.message) || err), keys: [] }),
    };
  }
};

// Simple key-value read/write endpoint backed by Netlify Blobs.
// Replaces the Claude-artifact-only window.storage API so the app
// keeps saving correctly once deployed as a real site.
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
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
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
      body: JSON.stringify({ error: 'BLOBS_TOKEN environment variable is not set in Netlify (Project configuration -> Environment variables).' }),
    };
  }

  try {
    const s = store();

    if (event.httpMethod === 'GET') {
      const key = event.queryStringParameters && event.queryStringParameters.key;
      if (!key) return { statusCode: 400, headers: cors, body: JSON.stringify({ error: 'key required' }) };
      const value = await s.get(key);
      return {
        statusCode: 200,
        headers: { ...cors, 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: value === null ? null : value }),
      };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      if (!body.key) return { statusCode: 400, headers: cors, body: JSON.stringify({ error: 'key required' }) };
      await s.set(body.key, body.value);
      return { statusCode: 200, headers: { ...cors, 'Content-Type': 'application/json' }, body: JSON.stringify({ ok: true }) };
    }

    if (event.httpMethod === 'DELETE') {
      const key = event.queryStringParameters && event.queryStringParameters.key;
      if (!key) return { statusCode: 400, headers: cors, body: JSON.stringify({ error: 'key required' }) };
      await s.delete(key);
      return { statusCode: 200, headers: { ...cors, 'Content-Type': 'application/json' }, body: JSON.stringify({ ok: true }) };
    }

    return { statusCode: 405, headers: cors, body: 'Method not allowed' };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: String((err && err.message) || err) }),
    };
  }
};

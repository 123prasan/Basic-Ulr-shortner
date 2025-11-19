const express = require("express");
const path = require("path");
const mongoose = require('mongoose');
const urlData = require('./url.js');
const dns = require("dns").promises;
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

mongoose.connect("")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));


function getshortUrl(url) {
  let randomNum = `${Math.floor(Math.random() * 1000 + 1)}`;
  let randomNum2=`${Math.floor(Math.random() * 100 + 1)}`;

  
  function digitToLetter(n) {
    return String.fromCharCode(97 + n);  // 0→a, 1→b ... 9→j
  }
 
  return( randomNum
    .split("")
    .map(d => digitToLetter(parseInt(d)))
    .join(''))+randomNum2;
  
   
  

}




async function validateUrl(url) {
  try {
    
    if (!/^https?:\/\//i.test(url)) {
      url = "http://" + url;
    }

    const hostname = new URL(url).hostname;

    await dns.lookup(hostname);

    return true; // Domain exists
  } catch {
    return false; // Invalid or cannot resolve
  }
}
function normalizeUrl(url) {
  if (!/^https?:\/\//i.test(url)) {
    return "https://" + url;
  }
  return url;
}

app.post('/shorten', async (req, res) => {
  try {
    let url = req.body.url;

    if (!url || !validateUrl(url)) {
      return res.status(400).json({ error: "Invalid URL" });
    }
   url=normalizeUrl(url);
    const exists = await urlData.findOne({ url });
    if (exists) {
      return res.status(200).json({
        message: "URL already exists",
        shorturl: `http://localhost:5000/${exists.shortUrl}`
      });
    }

    const shortCode = getshortUrl(url);
    while(await urlData.findOne({shortUrl:shortCode})){
      shortCode=getshortUrl(url);
    }
    
    const newUrl = new urlData({
      url: url,
      shortUrl: shortCode
    });

    await newUrl.save();

    return res.status(200).json({
      message: "URL shortened successfully",
      shorturl: `http://localhost:5000/${shortCode}`
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});


app.get('/:shortUrl', async (req, res) => {
  try {
    const record = await urlData.findOne({ shortUrl: req.params.shortUrl });

    if (!record) {
      return res.status(404).send("Short URL not found");
    }

    return res.redirect(record.url);

  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(5000, () => {
  console.log("Server running on 5000");
});

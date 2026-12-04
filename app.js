// Import the Express.js framework
const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
// Create an instance of the Express application.
const app = express();

app.use(express.static(path.join(__dirname, 'images')));

//Middleware to parse request bodies
app.use(express.urlencoded({ extended: true }));

const uploadDirectory = path.join(__dirname, 'images', 'uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const imageExtensions = {
  'image/gif': '.gif',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
      callback(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${imageExtensions[file.mimetype]}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!imageExtensions[file.mimetype]) {
      return callback(new Error('Choose a JPG, PNG, GIF, or WEBP image.'));
    }
    callback(null, true);
  }
});

function getImageName(req, fallback) {
  if (req.file) {
    return `/uploads/${req.file.filename}`;
  }

  const imageName = typeof req.body.imageName === 'string' ? req.body.imageName.trim() : '';
  if (!imageName) {
    return fallback || '';
  }

  try {
    const imageUrl = new URL(imageName);
    if (imageUrl.protocol === 'http:' || imageUrl.protocol === 'https:') {
      return imageUrl.toString();
    }
  } catch (error) {
    return '';
  }
  return '';
}

function uploadErrorMessage(error) {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return 'Images must be 5 MB or smaller.';
  }
  return error.message || 'The image could not be uploaded.';
}

function isValidMemory({ title, mood, details, imageName }) {
  return Boolean(
    typeof title === 'string' && title.trim() &&
    ['Excited', 'Angry', 'Sad', 'Calm'].includes(mood) &&
    typeof details === 'string' && details.trim() &&
    typeof imageName === 'string' && imageName
  );
}

// Specify the port for the server to listen on
const port = 3000;

//set EJS as the view engine
app.set('view engine', 'ejs');

// In-memory data to test layout using dummy memories
let memories = [
  { 
    id: 1, 
    title: 'My first memory', 
    mood: 'Excited', 
    details: 'What a wild, fun and crazy year 1 yeah? So many thing happened, memories, new people, explorations. Slowly growing and growing each day!', 
    imageName: '/firstMemory.jpg' 
  },
  { 
    id: 2, 
    title: 'Odd breakfast', 
    mood: 'Sad', 
    details: 'Well, somehow decided that having pizza leftovers with chili flakes for breakfast is a smart idea. Yeah it is NOT. Suffered abit throughtout the day, and kinda wish i just ate a simple pizza. Miss that i can\'t take spice as usual and have to tone it down. But its alright, at least can taste and experience it, rather than none at all! :)', 
    imageName: '/pizzaBreakfast.jpg' 
  },
  { 
    id: 3, 
    title: 'Rainy Day Coffee', 
    mood: 'Calm', 
    details: 'The rain completely poured down out of nowhere today. Decided to sit by the window at a local cafe with a warm latte. There is something incredibly peaceful about watching the city slow down when it rains.', 
    imageName: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600' 
  },
  { 
    id: 4, 
    title: 'Lost My Keys Again', 
    mood: 'Angry', 
    details: 'Spent a solid 45 minutes tearing my entire room apart looking for my keys, only to find them sitting right inside my jacket pocket the whole time. Absolute waste of morning energy. Note to self: always put them in the bowl by the door!', 
    imageName: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=600' 
  },
  { 
    id: 5, 
    title: 'Concert of a Lifetime', 
    mood: 'Excited', 
    details: 'Unreal night! The bass was shaking the entire stadium floor and the crowd energy was completely infectious. Singing along to my favorite songs at the top of my lungs with thousands of strangers is a feeling I won’t forget anytime soon.', 
    imageName: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600' 
  },
  { 
    id: 6, 
    title: 'Evening Walk by the Pier', 
    mood: 'Calm', 
    details: 'Took a long walk tonight just to clear my head after a hectic week. The water was completely still, reflecting the city lights like a giant mirror. Sometimes taking 15 minutes to just breathe and look around is all you really need.', 
    imageName: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600' 
  },
  { 
    id: 7, 
    title: 'Burnt the Batch', 
    mood: 'Sad', 
    details: 'Attempted to bake chocolate chip cookies from scratch using an old family recipe. Got distracted scrolling through social media and forgot to set the oven timer. They ended up completely charred on the bottom. Huge disappointment.', 
    imageName: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600' 
  },
  { 
    id: 8, 
    title: 'Stuck in Endless Traffic', 
    mood: 'Angry', 
    details: 'A routine 20-minute drive turned into a complete multi-hour gridlock nightmare because of a minor fender bender upfront. Missed my appointment completely and spent the entire afternoon staring at brake lights.', 
    imageName: 'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=600' 
  },
  { 
    id: 9, 
    title: 'Chasing the Sunset', 
    mood: 'Excited', 
    details: 'Spontaneously drove out to the highest hill over looking the town just to catch the sunset. The sky turned into a beautiful mix of bright pink and gold. Moments like this remind me how awesome it is to just explore on a whim.', 
    imageName: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600' 
  }
];

// Route to retrieve and display all memories
app.get('/', function(req, res) {
    res.render('index', {
        memories: memories,
        selectedMood: 'All',
        activePage: 'home'  // <-- Tell EJS we are on the home page!
    });
});

// ----------- Adding of new memories ---------------------

// Route to retreieve and display addMemory form
app.get('/addMemory', function(req, res) {
    //render a view called "addMemory"
    res.render('addMemory', { 
        error: null,
        values: {},
        activePage: 'addMemory'  // <-- Tell EJS we are on the add Memory page!
    });
});

// Add a new memory memories
app.post('/addMemory', function(req, res, next) {
    imageUpload.single('imageFile')(req, res, function(error) {
      if (error) {
        return res.status(400).render('addMemory', {
          activePage: 'addMemory',
          error: uploadErrorMessage(error),
          values: req.body || {}
        });
      }

      const { title, mood, details } = req.body;
      const imageName = getImageName(req);
      const newMemory = {
        id: memories.reduce((highestId, memory) => Math.max(highestId, memory.id), 0) + 1,
        title,
        mood,
        details,
        imageName
      };

      if (!isValidMemory(newMemory)) {
        const renderError = () => res.status(400).render('addMemory', {
          activePage: 'addMemory',
          error: imageName ? 'Complete all fields before saving.' : 'Add an image using a link or upload.',
          values: req.body
        });
        if (req.file) {
          return fs.unlink(req.file.path, function(unlinkError) {
            if (unlinkError) return next(unlinkError);
            renderError();
          });
        }
        return renderError();
      }

      memories.push(newMemory);
      res.redirect('/');
    });
});

// ------------ Update memories section ----------------------------------
// Update a Memory by ID - First Find the memory
app.get('/memories/:id/update', function(req, res)  {
    //find Memory to update based on Memory ID selected
    //capture the value specified in the URL for the id parameter and store in MemoryId variable
    const memoryID = parseInt(req.params.id);
    
    //Finding a Memory in the 'memories' array with a matching id to update
    //Memory found will be stored in updateMemory variable
    const updateMemory = memories.find(function(memories) {
        return memories.id === parseInt(memoryID);
    });
    if (!updateMemory) {
      return res.status(404).send('Memory not found.');
    }
    //render the view 'updateMemory' and pass the updateMemory varible to the page updateMemory.ejs to be displayed.
    res.render('updateMemory', {
        updateMemory,
        error: null,
        activePage: ''
    });
});

// Update a memory by ID - Update the memory information
app.post('/memories/:id/update', function(req, res, next) {
    const memoryID = parseInt(req.params.id);

    imageUpload.single('imageFile')(req, res, function(error) {
      if (error) {
        const existingMemory = memories.find(memory => memory.id === memoryID);
        if (!existingMemory) return res.status(404).send('Memory not found.');
        return res.status(400).render('updateMemory', {
          updateMemory: {
            ...existingMemory,
            title: req.body.title || existingMemory.title,
            mood: req.body.mood || existingMemory.mood,
            details: req.body.details || existingMemory.details,
            imageName: req.body.imageName || existingMemory.imageName
          },
          activePage: '',
          error: uploadErrorMessage(error)
        });
      }

      const existingMemory = memories.find(memory => memory.id === memoryID);
      if (!existingMemory) return res.status(404).send('Memory not found.');

      const { title, mood, details } = req.body;
      const updatedMemory = {
        id: memoryID,
        title,
        mood,
        details,
        imageName: getImageName(req, existingMemory.imageName)
      };

      if (!isValidMemory(updatedMemory)) {
        const renderError = () => res.status(400).render('updateMemory', {
          updateMemory: { ...existingMemory, ...updatedMemory },
          activePage: '',
          error: updatedMemory.imageName
            ? 'Complete all fields before saving.'
            : 'Enter a valid http or https image link, or upload an image.'
        });
        if (req.file) {
          return fs.unlink(req.file.path, function(unlinkError) {
            if (unlinkError) return next(unlinkError);
            renderError();
          });
        }
        return renderError();
      }

      memories = memories.map(memory => memory.id === memoryID ? updatedMemory : memory);
      res.redirect('/');
    });
});

// ------- Delete memory Section -------------------
// Delete an memories by ID
app.get('/memories/:id/delete', function(req, res) {
    const memoryID = parseInt(req.params.id);

    // Filter out the deleted memories
    memories = memories.filter(memories => memories.id !== memoryID);
    //Redirect back to index page after deleting the memories ID
    res.redirect('/')
});

// ------------ Filtering section ----------------------------------
app.post('/', function(req, res) {
    // 1. Grab the string value directly from the form submission
    const chosenMood = req.body.mood; // e.g., "Excited"
    console.log(chosenMood)
    // 2. Filter the memories array automatically
    // This goes through every memory and checks if its mood matches the chosenMood
    const filteredMemories = chosenMood === 'All'
      ? memories
      : memories.filter(memory => memory.mood === chosenMood);

    res.render('index', {
        memories: filteredMemories,
        selectedMood: chosenMood,
        activePage: 'home'
    });
});


// Start the server and listen on the specified port
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});

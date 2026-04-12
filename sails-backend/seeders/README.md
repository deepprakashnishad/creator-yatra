# Database Seeders

This directory contains all database seeders for the Creator Yatra platform.

## 📁 Structure

```
seeders/
├── index.js                  # Main seeder runner
├── bootstrap-runner.js       # Bootstrap integration helper
├── permission.seeder.js      # Permission seeder
├── role.seeder.js           # Role seeder
├── role-permission.seeder.js # Role-Permission mapping
├── user-basic.seeder.js     # Minimal user seeder (admin + creator)
├── user.seeder.js           # User seeder
└── competition.seeder.js    # Competition seeder (50 test competitions)
└── submission.seeder.js     # Submission seeder (mixed scenarios)
```

## 🚀 Usage

### Run All Seeders

```bash
# From project root
node seeders/index.js

# Or from seeders directory
cd seeders && node index.js
```

### Run Specific Seeder

```bash
node seeders/index.js permission
node seeders/index.js role
node seeders/index.js rolePermission
node seeders/index.js userBasic
node seeders/index.js competition
node seeders/index.js submission
```

### Clear All Data (⚠️ Use with caution!)

```bash
node seeders/index.js clear
```

### Clear Specific Seeder Data

```bash
node seeders/index.js clear permission
```

## 🔧 Bootstrap Integrationuncomment in `config/bootstrap.js`:

```javascript
// In config/bootstrap.js
const seedRunner = require('../seeders/bootstrap-runner');

module.exports.bootstrap = async function() {
  // ... other bootstrap code ...
  
  // Run seeders (uncomment to enable)
  await seedRunner.run({
    enabled: true,
    skipOnProduction: true,  // Don't seed in production
    only: null  // or specify: ['permission', 'role', 'rolePermission']
  });
  
  // ... rest of bootstrap code ...
};
```

**Note:** It's recommended to run seeders manually using `npm run seed` rather than automatically on every server start./ ... rest of bootstrap code ...
};
```

## 📝 Creating New Seeders

### 1. Create Seeder File

Create a new file in `seeders/` directory:

```javascript
// seeders/example.seeder.js

module.exports = {
  
  /**
   * Seed data
   * @param {boolean} force - Force re-seed
   * @returns {Promise<Object>} Statistics
   */
  seed: async function(force = false) {
    sails.log.info('🌱 Seeding examples...');
    
    try {
      const data = [
        { name: 'Example 1', value: 'test' },
        { name: 'Example 2', value: 'test' }
      ];
      
      let created = 0;
      let existing = 0;
      
      for (const item of data) {
        const exists = await sails.models.example.findOne({ name: item.name });
        
        if (!exists) {
          await sails.models.example.create(item);
          created++;
        } else {
          existing++;
        }
      }
      
      sails.log.info(`✅ Examples seeded: ${created} created, ${existing} existing`);
      
      return {
        success: true,
        created,
        existing,
        total: created + existing
      };
      
    } catch (err) {
      sails.log.error('❌ Error seeding examples:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },
  
  /**
   * Clear all data (optional)
   * @returns {Promise<Object>} Statistics
   */
  clear: async function() {
    sails.log.warn('🗑️  Clearing examples...');
    
    try {
      const result = await sails.models.example.destroy({});
      sails.log.info(`✅ Cleared ${result.length} examples`);
      
      return {
        success: true,
        deleted: result.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing examples:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }
  
};
```

### 2. Register Seeder

Add to `seeders/index.js`:

```javascript
const seeders = {
  permission: require('./permission.seeder'),
  example: require('./example.seeder'),  // Add your seeder
};

const seederOrder = [
  'permission',
  'example',  // Add to execution order
];
```

## ⚙️ Seeder Best Practices

### 1. Use sails.models for Model Access
**IMPORTANT:** Always use `sails.models.modelname` (lowercase) instead of global model names:

```javascript
// ✅ CORRECT
const user = await sails.models.user.findOne({ email: 'test@example.com' });
await sails.models.permission.create(data);

// ❌ INCORRECT (will fail when run standalone)
const user = await User.findOne({ email: 'test@example.com' });
await Permission.create(data);
```

### 2. Idempotent Seeders
Always check if data exists before creating:

```javascript
const existing = await sails.models.example.findOne({ uniqueField: value });
if (!existing) {
  await sails.models.example.create(data);
}
```

### 3. Return Statistics
Always return an object with statistics:

```javascript
return {
  success: true,
  created: 5,
  updated: 2,
  existing: 10,
  total: 17
};
```

### 4. Error Handling
Wrap in try-catch and log appropriately:

```javascript
try {
  // Seeding logic
} catch (err) {
  sails.log.error('❌ Error:', err);
  return { success: false, error: err.message };
}
```

### 5. Respect Order
Maintain dependency order in `seederOrder` array:
- First: Independent entities (permissions, roles)
- Middle: Dependent entities (users)
- Last: Relationships (role-permission mappings, user-role assignments)

- **Features**: Auto-update if permission details change

### ✅ Role Seeder
- **File**: `role.seeder.js`
- **Records**: 4 roles (participant, creator, judge, admin)
- **Features**: Auto-update if role details change

### ✅ Role-Permission Seeder
- **File**: `role-permission.seeder.js`
- **Records**: Maps permissions to roles
- **Dependencies**: Requires permission and role seeders to run first
- **Participant**: 7 permissions
- **Creator**: 24 permissions
- **Judge**: 7 permissions
- **Admin**: 40 permissions

### 🔜 Upcoming Seeders
- Competition Seeder: 50 competitions for testing across draft/active/judging/completed with varied visibility modes

## 🐛 Troubleshooting

### Error: "Cannot read properties of undefined (reading 'permission')"
This means `sails.models` is undefined. This is automatically handled by the seeder runner (`seeders/index.js`) which sets `global.sails` after loading. If you're running seeders in a custom way, ensure Sails is loaded and available globally.

### Error: "Model not found"
Make sure you're using `sails.models.modelname` (lowercase) instead of global model names like `Permission` or `User`. Models must be accessed through the sails instance.

### Error: "Duplicate key"
Seeder is trying to create data that already exists. Ensure your uniqueness checks are correct and using `findOne()` before `create()`.

### Seeder runs but no data appears
- Check database connection in bootstrap logs
- Ensure models are properly defined in `api/models/`
- Verify model names are lowercase when accessed via `sails.models`

### Error: "setting should be an array of strings"
This is a harmless warning from Sails. It doesn't affect seeding functionality.

## 📚 Additional Resources

- [Sails Models Documentation](https://sailsjs.com/documentation/concepts/models-and-orm)
- [MongoDB Documentation](https://docs.mongodb.com/)
- Project Documentation: `/sails-backend/PERMISSION-SYSTEM.md`

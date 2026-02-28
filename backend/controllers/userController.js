const User = require('../models/User');

// @desc    Create new user (HR only)
// @route   POST /api/users
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, managerId, assignedUserId, department } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Validate manager exists if provided
    if (managerId) {
      const manager = await User.findById(managerId);
      if (!manager || (manager.role !== 'MANAGER' && manager.role !== 'HR')) {
        return res.status(400).json({ message: 'Invalid manager selected' });
      }
    }

    // Validate assigned user exists if provided
    if (assignedUserId) {
      const assignedUser = await User.findById(assignedUserId);
      if (!assignedUser) {
        return res.status(400).json({ message: 'Invalid assigned user selected' });
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'EMPLOYEE',
      managerId: managerId || null,
      assignedUserId: assignedUserId || null,
      department: department || '',
    });

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all users
// @route   GET /api/users
exports.getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    let query = {};

    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(query)
      .populate('managerId', 'name email role')
      .populate('assignedUserId', 'name email role')
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('managerId', 'name email role')
      .populate('assignedUserId', 'name email role');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, managerId, assignedUserId, department, isActive, password } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check email uniqueness if changed
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    user.department = department !== undefined ? department : user.department;
    user.managerId = managerId !== undefined ? managerId : user.managerId;
    user.assignedUserId = assignedUserId !== undefined ? assignedUserId : user.assignedUserId;
    user.isActive = isActive !== undefined ? isActive : user.isActive;

    if (password) {
      user.password = password;
    }

    await user.save();

    const updatedUser = await User.findById(user._id)
      .populate('managerId', 'name email role')
      .populate('assignedUserId', 'name email role');

    res.json({ message: 'User updated successfully', user: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete user (soft delete)
// @route   DELETE /api/users/:id
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'HR') {
      return res.status(400).json({ message: 'Cannot delete HR user' });
    }

    user.isActive = false;
    await user.save();

    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get managers and assigned users for dropdowns
// @route   GET /api/users/hierarchy/options
exports.getHierarchyOptions = async (req, res) => {
  try {
    const managers = await User.find({ role: { $in: ['MANAGER', 'HR'] }, isActive: true })
      .select('name email role');
    const assignedUsers = await User.find({ role: { $in: ['ASSIGNED', 'HR'] }, isActive: true })
      .select('name email role');

    res.json({ managers, assignedUsers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

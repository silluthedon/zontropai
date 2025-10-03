import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { User, Save, Edit3 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

const schema = yup.object().shape({
  fullName: yup.string().required('Full name is required'),
  phone: yup.string()
    .matches(/^\+880\d{10}$/, 'Phone must be in +880XXXXXXXXXX format')
    .required('Phone number is required'),
  address: yup.string().required('Address is required'),
});

interface ProfileFormData {
  fullName: string;
  phone: string;
  address: string;
}

const UserProfile: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      fullName: profile?.full_name || '',
      phone: profile?.phone || '+880',
      address: profile?.address || '',
    },
  });

  React.useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.full_name || '',
        phone: profile.phone || '+880',
        address: profile.address || '',
      });
    }
  }, [profile, reset]);

  const onSubmit = async (data: ProfileFormData) => {
    if (!user) {
      toast.error('Please log in to update your profile');
      return;
    }

    setSaving(true);
    console.log('🔄 Updating profile for user:', user.id, data);

    try {
      // Strategy 1: Try upsert first
      console.log('📝 Attempting upsert...');
      const { data: upsertData, error: upsertError } = await supabase
        .from('user_profiles')
        .upsert([{
          id: user.id,
          full_name: data.fullName,
          phone: data.phone,
          address: data.address,
          updated_at: new Date().toISOString(),
        }], {
          onConflict: 'id',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (upsertError) {
        console.log('⚠️ Upsert failed, trying direct update:', upsertError);
        
        // Strategy 2: Try direct update
        const { data: updateData, error: updateError } = await supabase
          .from('user_profiles')
          .update({
            full_name: data.fullName,
            phone: data.phone,
            address: data.address,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id)
          .select()
          .single();

        if (updateError) {
          console.log('⚠️ Update failed, trying insert:', updateError);
          
          // Strategy 3: Try insert
          const { data: insertData, error: insertError } = await supabase
            .from('user_profiles')
            .insert([{
              id: user.id,
              full_name: data.fullName,
              phone: data.phone,
              address: data.address,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }])
            .select()
            .single();

          if (insertError) {
            console.error('❌ All profile update strategies failed:', insertError);
            throw new Error('Failed to update profile. Please try again.');
          }
          
          console.log('✅ Profile inserted successfully:', insertData);
        } else {
          console.log('✅ Profile updated successfully:', updateData);
        }
      } else {
        console.log('✅ Profile upserted successfully:', upsertData);
      }

      // Refresh profile data
      await refreshProfile();
      
      toast.success('Profile updated successfully!');
      setIsEditing(false);
      
    } catch (error: any) {
      console.error('❌ Profile update error:', error);
      toast.error(error.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    reset({
      fullName: profile?.full_name || '',
      phone: profile?.phone || '+880',
      address: profile?.address || '',
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    reset({
      fullName: profile?.full_name || '',
      phone: profile?.phone || '+880',
      address: profile?.address || '',
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary-100 p-3 rounded-full">
            <User className="w-8 h-8 text-primary-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">My Profile</h2>
            <p className="text-gray-600">Manage your personal information</p>
          </div>
        </div>
        
        {!isEditing && (
          <button
            onClick={handleEdit}
            className="flex items-center gap-2 bg-primary-50 text-primary-600 hover:bg-primary-100 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            <Edit3 size={18} />
            Edit Profile
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              {...register('fullName')}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              placeholder="Enter your full name"
            />
            {errors.fullName && (
              <p className="text-red-500 text-sm mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number *
            </label>
            <input
              type="tel"
              {...register('phone')}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              placeholder="+8801234567890"
            />
            {errors.phone && (
              <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address *
            </label>
            <textarea
              {...register('address')}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors resize-none"
              placeholder="Enter your complete address"
            />
            {errors.address && (
              <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>
            )}
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Email Address
              </label>
              <p className="text-gray-800 font-medium">{user?.email || 'Not provided'}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Full Name
              </label>
              <p className="text-gray-800 font-medium">{profile?.full_name || 'Not provided'}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Phone Number
              </label>
              <p className="text-gray-800 font-medium">{profile?.phone || 'Not provided'}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Member Since
              </label>
              <p className="text-gray-800 font-medium">
                {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'Unknown'}
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Address
            </label>
            <p className="text-gray-800 font-medium">{profile?.address || 'Not provided'}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
import React, { useEffect, useState } from 'react';

import {
  Alert,
  Button,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';

import { Ionicons } from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';


const API_BASE_URL = 'http://localhost:5000';

const showAlert = (
  title: string,
  message: string
) => {

  if (Platform.OS === 'web') {

    window.alert(
      `${title}\n\n${message}`
    );

  } else {

    Alert.alert(
      title,
      message
    );

  }

};


type CandidateProfile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  skills: string[];
  gender: string;

  profileImage: string | null;
  resume: string | null;
  resumeName: string;
};


type FileData = {
  uri: string;
  name: string;
  type: string;
};

const availableSkills = [
  'JavaScript',
  'TypeScript',
  'React',
  'React Native',
  'Node.js',
  'Express.js',
  'MongoDB',
  'Firebase',
  'Flutter',
  'Dart',
  'Python',
  'Java',
  'C++',
  'HTML',
  'CSS',
  'SQL',
  'MySQL',
  'PostgreSQL',
  'Git',
  'GitHub',
  'AWS',
  'Docker',
  'Next.js',
  'Angular',
  'Vue.js',
  'Redux',
  'REST API',
];


const emptyProfile: CandidateProfile = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  skills: [],
  gender: '',
  profileImage: null,
  resume: null,
  resumeName: ''
};


export default function App() {

  const [editProfile, setEditProfile] =
    useState<CandidateProfile>(emptyProfile);

  const [savedProfile, setSavedProfile] =
    useState<CandidateProfile>(emptyProfile);

  const [isEditing, setIsEditing] =
    useState(true);

  const [isLoading, setIsLoading] =
    useState(false);

  const [profileImageFile, setProfileImageFile] =
    useState<FileData | null>(null);

  const [resumeFile, setResumeFile] =
    useState<FileData | null>(null);


  const [skillInput, setSkillInput] =
    useState('');

  const [emailError, setEmailError] =
    useState('');

  const [phoneError, setPhoneError] =
    useState('');

  const validateEmail = (email: string) => {

    if (!email.trim()) {
      return '';
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address.';
    }

    return '';
  };

  const validatePhone = (phone: string) => {

    if (!phone.trim()) {
      return '';
    }

    const phoneRegex =
      /^[6-9][0-9]{9}$/;

    if (!phoneRegex.test(phone)) {
      return 'Please enter a valid 10-digit phone number.';
    }

    return '';
  };

  const filteredSkills =
    skillInput.trim().length === 0
      ? []
      : availableSkills.filter((skill) =>

        skill
          .toLowerCase()
          .includes(skillInput.toLowerCase())

      )
        .filter(
          (skill) =>
            !editProfile.skills.includes(skill)
        )
        .slice(0, 6);

  const addSkill = (skill: string) => {

    if (
      editProfile.skills.includes(skill)
    ) {
      return;
    }

    setEditProfile({
      ...editProfile,

      skills: [
        ...editProfile.skills,
        skill,
      ],
    });

    setSkillInput('');
  };


  const removeSkill = (skill: string) => {

    setEditProfile({
      ...editProfile,

      skills:
        editProfile.skills.filter(
          (item) => item !== skill
        ),

    });

  };

  const pickProfileImage = async () => {

    if (!isEditing) {
      return;
    }


    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();


    if (!permission.granted) {

      Alert.alert(
        'Permission required',
        'Please allow acess to your photos.'
      );
      return;
    }


    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,

      });


    if (result.canceled) {
      return;
    }


    const asset = result.assets[0];

    const fileData: FileData = {

      uri: asset.uri,
      name:
        asset.fileName ||
        `profile-${Date.now()}.jpg`,
      type:
        asset.mimeType ||
        'image/jpeg',

    };


    setProfileImageFile(fileData);

    setEditProfile({
      ...editProfile,
      profileImage: asset.uri,

    });

  };


  const pickResume = async () => {
    if (!isEditing) {
      return;
    }


    const result =
      await DocumentPicker.getDocumentAsync({

        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],

        copyToCacheDirectory: true,

      });


    if (result.canceled) {
      return;
    }


    const asset = result.assets[0];

    const fileData: FileData = {
      uri: asset.uri,
      name: asset.name,
      type:
        asset.mimeType ||
        'application/pdf',

    };

    setResumeFile(fileData);

    setEditProfile({

      ...editProfile,
      resume: asset.name,

    });

  };


  const appendFileToFormData = async (
    formData: FormData,
    fieldName: string,
    file: FileData
  ) => {
    if (Platform.OS === 'web') {

      const response =
        await fetch(file.uri);

      const blob =
        await response.blob();

      formData.append(
        fieldName,
        blob,
        file.name
      );
      return;
    }

    formData.append(
      fieldName,
      {
        uri: file.uri,
        name: file.name,
        type: file.type,
      } as any
    );
  };


  const saveProfile = async () => {

    // Check required fields
    if (
      !editProfile.firstName.trim() ||
      !editProfile.lastName.trim() ||
      !editProfile.email.trim() ||
      !editProfile.phone.trim()
    ) {

      showAlert(
        'Missing information',
        'First name, last name, email and phone are required.'
      );

      return;
    }


    const currentEmailError =
      validateEmail(
        editProfile.email
      );


    const currentPhoneError =
      validatePhone(
        editProfile.phone
      );

    setEmailError(
      currentEmailError
    );

    setPhoneError(
      currentPhoneError
    );


    if (
      currentEmailError !== '' ||
      currentPhoneError !== ''
    ) {

      return;
    }

    try {
      setIsLoading(true);

      const formData =
        new FormData();

      formData.append(
        'firstName',
        editProfile.firstName
      );

      formData.append(
        'lastName',
        editProfile.lastName
      );

      formData.append(
        'email',
        editProfile.email
      );

      formData.append(
        'phone',
        editProfile.phone
      );

      formData.append(
        'gender',
        editProfile.gender
      );

      formData.append(
        'skills',
        JSON.stringify(
          editProfile.skills
        )
      );

      if (profileImageFile) {

        await appendFileToFormData(
          formData,
          'profileImage',
          profileImageFile
        );

      }


      if (resumeFile) {

        await appendFileToFormData(
          formData,
          'resume',
          resumeFile
        );
      }

      if (resumeFile) {

        formData.append(
          'resumeName',
          resumeFile.name
        );
      }


      const response =
        await fetch(
          `${API_BASE_URL}/api/candidates`,
          {
            method: 'POST',

            body: formData,
          }
        );


      const data =
        await response.json();

      if (!response.ok) {

        throw new Error(
          data.message ||
          'Failed to save candidate.'
        );
      }


      const candidate =
        data.candidate;


      const updatedProfile:
        CandidateProfile = {

        firstName:
          candidate.firstName || '',

        lastName:
          candidate.lastName || '',

        email:
          candidate.email || '',

        phone:
          candidate.phone || '',

        skills:
          candidate.skills || [],

        gender:
          candidate.gender || '',

        profileImage:
          candidate.profileImage
            ? String(candidate.profileImage)
            : editProfile.profileImage,

        resume:
          candidate.resume
            ? String(candidate.resume)
            : editProfile.resume,

        resumeName:
          candidate.resumeName ||
          editProfile.resumeName ||
          '',

      };

      setSavedProfile(
        updatedProfile
      );

      setEditProfile(
        updatedProfile
      );

      setProfileImageFile(null);
      setResumeFile(null);
      setIsEditing(false);

      showAlert(
        'Success',
        data.message ||
        'Candidate profile saved successfully.'
      );
    }

    catch (error: any) {

      console.error(
        'Save profile error:',
        error
      );


      showAlert(
        'Error',
        error.message ||
        'Could not save candidate profile.'
      );

    }

    finally {

      setIsLoading(false);

    }

  };


  // const loadProfile = async () => {

  //   if (
  //     !editProfile.email.trim() ||
  //     !editProfile.phone.trim()
  //   ) {

  //     showAlert(
  //       'Enter details',
  //       'Enter email and phone number first.'
  //     );

  //     return;
  //   }


  //   try {

  //     setIsLoading(true);

  //     const response =
  //       await fetch(

  //         `${API_BASE_URL}/api/candidates` +
  //         `?email=${encodeURIComponent(
  //           editProfile.email
  //         )}` +
  //         `&phone=${encodeURIComponent(
  //           editProfile.phone
  //         )}`

  //       );


  //     const data =
  //       await response.json();


  //     if (!response.ok) {

  //       throw new Error(
  //         data.message ||
  //         'Candidate not found.'
  //       );

  //     }


  //     const candidate =
  //       data.candidate;


  //     const profile:
  //       CandidateProfile = {

  //       firstName:
  //         candidate.firstName || '',

  //       lastName:
  //         candidate.lastName || '',

  //       email:
  //         candidate.email || '',

  //       phone:
  //         candidate.phone || '',

  //       skills:
  //         candidate.skills || [],

  //       gender:
  //         candidate.gender || '',

  //       profileImage:
  //         candidate.profileImage
  //           ? String(candidate.profileImage)
  //           : null,

  //       resume:
  //         candidate.resume
  //           ? String(candidate.resume)
  //           : null,

  //      resumeName:
  //         candidate.resumeName || '',

  //     };


  //     setEditProfile(
  //       profile
  //     );

  //     setSavedProfile(
  //       profile
  //     );


  //     setProfileImageFile(
  //       null
  //     );

  //     setResumeFile(
  //       null
  //     );


  //     setIsEditing(false);


  //     showAlert(
  //       'Profile loaded',
  //       'Candidate details loaded successfully.'
  //     );

  //   }

  //   catch (error: any) {

  //     console.error(
  //       'Load profile error:',
  //       error
  //     );


  //     showAlert(
  //       'Error',
  //       error.message ||
  //       'Could not load candidate.'
  //     );

  //   }

  //   finally {
  //     setIsLoading(false);
  //   }
  // };


  const editProfileHandler = () => {

    setEmailError('');
    setPhoneError('');
    setIsEditing(true);
  };


  const discardChanges = () => {
    setEditProfile(savedProfile);
    setProfileImageFile(null);
    setResumeFile(null);
    setSkillInput('');
    setEmailError('');
    setPhoneError('');
    setIsEditing(false);
  };


  const getProfileImageUrl = () => {

    if (!editProfile.profileImage) {
      return null;
    }


    // If it is already a local image URI
    if (
      editProfile.profileImage.startsWith('file://') ||
      editProfile.profileImage.startsWith('blob:') ||
      editProfile.profileImage.startsWith('data:')
    ) {

      return editProfile.profileImage;

    }

    // MongoDB GridFS file
    return (
      `${API_BASE_URL}/api/candidates/image/` +
      `${editProfile.profileImage}`
    );

  };


  return (

    <View style={styles.container}>

      <StatusBar style="light" />


      <View style={styles.header}>

        <Text style={styles.title}>
          Candidate Profile
        </Text>


        <View style={styles.headerSpacer} />

      </View>


      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={
          styles.scrollContent
        }
        keyboardShouldPersistTaps="handled"
      >

        <View style={styles.subContainer}>
          <View style={styles.leftContainer}>

            <TouchableOpacity
              style={styles.profileImageContainer}
              onPress={pickProfileImage}
              disabled={!isEditing}
            >

              {getProfileImageUrl() ? (
                <Image
                  source={{
                    uri: getProfileImageUrl()!,
                  }}
                  style={styles.profileImage}
                />
              ) : (
                <Ionicons
                  name="person"
                  size={90}
                  color="#999999"
                />
              )}
            </TouchableOpacity>



            {isEditing && !editProfile.profileImage && !profileImageFile && (
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={pickProfileImage}
              >
                <Ionicons
                  name="image-outline"
                  size={22}
                  color="white"
                />

                <Text style={styles.uploadButtonText}>
                  Upload Image
                </Text>
              </TouchableOpacity>
            )}

            {profileImageFile && (

              <Text
                style={styles.fileName}
                numberOfLines={1}
              >
                {profileImageFile.name}
              </Text>

            )}

            {!isEditing && (

              <TouchableOpacity
                style={styles.editButton}
                onPress={editProfileHandler}
              >

                <Ionicons
                  name="create-outline"
                  size={20}
                  color="white"
                />

                <Text style={styles.buttonText}>
                  Edit Profile
                </Text>

              </TouchableOpacity>

            )}

          </View>



          <View style={styles.rightContainer}>

            <View style={styles.inputRow}>
              <View style={styles.inputBlock}>

                <Text style={styles.label}>
                  First Name
                </Text>

                <TextInput

                  style={[
                    styles.input,
                    !isEditing &&
                    styles.disabledInput,
                  ]}
                  placeholder="Enter first name"
                  placeholderTextColor="#777"
                  value={
                    editProfile.firstName
                  }

                  onChangeText={(text) =>
                    setEditProfile({
                      ...editProfile, firstName: text,

                    })
                  }

                  editable={isEditing}
                />
              </View>

              <View style={styles.inputBlock}>
                <Text style={styles.label}>
                  Last Name
                </Text>

                <TextInput

                  style={[
                    styles.input,
                    !isEditing &&
                    styles.disabledInput,
                  ]}

                  placeholder="Enter last name"
                  placeholderTextColor="#777"
                  value={
                    editProfile.lastName
                  }

                  onChangeText={(text) =>
                    setEditProfile({
                      ...editProfile, lastName: text,
                    })
                  }

                  editable={isEditing}
                />
              </View>
            </View>

            <View style={styles.inputRow}>

              {/* EMAIL */}
              <View style={styles.inputBlock}>

                <Text style={styles.label}>
                  Email
                </Text>

                <TextInput
                  style={[
                    styles.input,
                    emailError !== '' && styles.inputError,
                    !isEditing && styles.disabledInput,
                  ]}
                  placeholder="Enter email"
                  placeholderTextColor="#777"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={editProfile.email}

                  onChangeText={(text) => {

                    setEditProfile({
                      ...editProfile,
                      email: text,
                    });

                    setEmailError(
                      validateEmail(text)
                    );

                  }}

                  editable={isEditing}
                />

                {isEditing && emailError !== '' && (
                  <Text style={styles.errorText}>
                    {emailError}
                  </Text>
                )}

              </View>


              {/* PHONE NUMBER */}
              <View style={styles.inputBlock}>

                <Text style={styles.label}>
                  Phone Number
                </Text>

                <TextInput
                  style={[
                    styles.input,
                    phoneError !== '' && styles.inputError,
                    !isEditing && styles.disabledInput,
                  ]}
                  placeholder="Enter phone number"
                  placeholderTextColor="#777"
                  keyboardType="numeric"
                  value={editProfile.phone}

                  onChangeText={(text) => {

                    // Allow numbers only
                    const numbersOnly =
                      text
                        .replace(/[^0-9]/g, '')
                        .slice(0, 10);

                    setEditProfile({
                      ...editProfile,
                      phone: numbersOnly,
                    });

                    setPhoneError(
                      validatePhone(numbersOnly)
                    );

                  }}

                  editable={isEditing}
                  maxLength={10}
                />

                {isEditing && phoneError !== '' && (
                  <Text style={styles.errorText}>
                    {phoneError}
                  </Text>
                )}

              </View>

            </View>




            <Text style={styles.label}>
              Skills
            </Text>

            {isEditing && (
              <TextInput
                style={styles.input}
                placeholder="Type a skill..."
                placeholderTextColor="#777"
                value={skillInput}
                onChangeText={setSkillInput}
              />
            )}

            {isEditing &&
              filteredSkills.length > 0 && (

                <View style={styles.suggestionsContainer}>

                  {filteredSkills.map(
                    (skill) => (

                      <TouchableOpacity
                        key={skill}
                        style={styles.suggestion}
                        onPress={() => addSkill(skill)}
                      >
                        <Ionicons
                          name="add-circle-outline"
                          size={18}
                          color="#8490ff"
                        />

                        <Text
                          style={styles.suggestionText}
                        >
                          {skill}
                        </Text>
                      </TouchableOpacity>

                    )
                  )}
                </View>
              )}

            <View
              style={styles.skillsContainer}
            >

              {editProfile.skills.map(
                (skill) => (

                  <View
                    key={skill}
                    style={styles.skillChip}
                  >

                    <Text
                      style={styles.skillChipText}
                    >
                      {skill}
                    </Text>

                    {isEditing && (

                      <TouchableOpacity
                        onPress={() =>
                          removeSkill(skill)
                        }
                      >

                        <Ionicons
                          name="close-circle"
                          size={18}
                          color="white"
                        />
                      </TouchableOpacity>

                    )}
                  </View>
                )
              )}
            </View>


            <Text style={styles.label}>
              Gender
            </Text>

            <View style={styles.genderContainer}>
              <TouchableOpacity
                style={[
                  styles.genderButton,
                  editProfile.gender === "Male" && styles.selectedGenderButton,
                ]}
                onPress={() =>
                  isEditing &&
                  setEditProfile({
                    ...editProfile,
                    gender: "Male",
                  })
                }
                disabled={!isEditing}
              >
                <View
                  style={[
                    styles.radioCircle,
                    editProfile.gender === "Male" && styles.radioCircleSelected,
                  ]}
                />
                <Text style={styles.genderText}>Male</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.genderButton,
                  editProfile.gender === "Female" && styles.selectedGenderButton,
                ]}
                onPress={() =>
                  isEditing &&
                  setEditProfile({
                    ...editProfile,
                    gender: "Female",
                  })
                }
                disabled={!isEditing}
              >
                <View
                  style={[
                    styles.radioCircle,
                    editProfile.gender === "Female" && styles.radioCircleSelected,
                  ]}
                />
                <Text style={styles.genderText}>Female</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.genderButton,
                  editProfile.gender === "Other" && styles.selectedGenderButton,
                ]}
                onPress={() =>
                  isEditing &&
                  setEditProfile({
                    ...editProfile,
                    gender: "Other",
                  })
                }
                disabled={!isEditing}
              >
                <View
                  style={[
                    styles.radioCircle,
                    editProfile.gender === "Other" && styles.radioCircleSelected,
                  ]}
                />
                <Text style={styles.genderText}>Other</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>
              Resume
            </Text>

            {isEditing && (
              <TouchableOpacity
                style={styles.resumeButton}
                onPress={pickResume}
              >
                <Ionicons
                  name="document-text-outline"
                  size={22}
                  color="white"
                />

                <Text style={styles.uploadButtonText}>
                  Upload Resume
                </Text>
              </TouchableOpacity>
            )}

            {resumeFile && (
              <View style={styles.resumeInfo}>
                <Ionicons
                  name="document-outline"
                  size={20}
                  color="#3341c3"
                />

                <Text
                  style={styles.resumeName}
                  numberOfLines={1}
                >
                  {resumeFile.name}
                </Text>
              </View>
            )}

            {!resumeFile && editProfile.resume && (
              <View style={styles.resumeInfo}>
                <Ionicons
                  name="document-outline"
                  size={20}
                  color="#3341c3"
                />

                <Text
                  style={styles.resumeName}
                  numberOfLines={1}
                >
                  {editProfile.resumeName || 'Resume uploaded'}
                </Text>
              </View>
            )}


            {isEditing && (

              <View
                style={styles.actionContainer}
              >

                <TouchableOpacity
                  style={styles.discardButton}
                  onPress={
                    discardChanges
                  }

                  disabled={isLoading}
                >

                  <Ionicons
                    name="close-outline"
                    size={20}
                    color="white"
                  />

                  <Text
                    style={
                      styles.buttonText
                    }
                  >
                    Discard Changes
                  </Text>

                </TouchableOpacity>


                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={
                    saveProfile
                  }
                  disabled={isLoading}
                >

                  <Ionicons
                    name="save-outline"
                    size={20}
                    color="white"
                  />

                  <Text
                    style={
                      styles.buttonText
                    }
                  >
                    {isLoading
                      ? 'Saving...'
                      : 'Save Changes'}
                  </Text>

                </TouchableOpacity>

              </View>

            )}

          </View>
        </View>
      </ScrollView>
    </View>
  );

}

const styles = StyleSheet.create({

  container: {

    flex: 1,
    backgroundColor: '#00142f',


  },

  header: {
    height: 100,
    width: '100%',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#444',
    paddingVertical: 50,
    position: 'relative',

  },


  title: {
    color: '#eaeaea',
    fontSize: 26,
    fontWeight: 'bold',
    marginLeft: 20,

  },


  headerSpacer: {
    flex: 1
  },

  scrollView: {
    backfaceVisibility: 'hidden',
    color: '#000825',
  },


  scrollContent: {
    padding: 30,
  },

  subContainer: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },


  leftContainer: {
    width: '32%',
    alignItems: 'center',
    paddingTop: 20,
    marginLeft: 50
  },


  profileImageContainer: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#313131',
    borderWidth: 1,
    borderColor: '#999999',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 20,
  },


  profileImage: {
    width: '100%',
    height: '100%',
  },


  uploadButton: {
    width: 180,
    height: 45,
    backgroundColor: '#3341c3',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,

  },


  editButton: {
    width: 180,
    height: 45,
    backgroundColor: '#3341c3',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
  },


  resumeButton: {
    width: '100%',
    height: 48,
    backgroundColor: '#3341c3',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,

  },


  saveButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#138b3f',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 5,

  },

  discardButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#9e0c0c',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 5,
  },

  disabledButton: {
    backgroundColor: '#555',
  },

  buttonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },

  uploadButtonText: {
    color: '#eaeaea',
    fontWeight: '600',
    marginLeft: 8,
  },






  rightContainer: {
    width: '55%',
    flexDirection: 'column',
    marginRight: 50,
  },

  inputRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  inputBlock: {
    width: '48%',
  },

  label: {
    color: '#eaeaea',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },

  input: {
    width: '100%',
    height: 48,
    backgroundColor: '#eaeaea',
    borderRadius: 8,
    paddingHorizontal: 15,
    color: '#000',
  },

  inputError: {
    borderWidth: 1,
    borderColor: '#ff4d4d',
  },

  errorText: {
    color: '#ff4d4d',
    fontSize: 12,
    marginTop: 5,
  },


  disabledInput: {
    backgroundColor: '#eaeaea',
    color: '#555',

  },


  suggestionsContainer: {
    backgroundColor: '#00236e',
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 12,
    overflow: 'hidden',
  },

  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#8d8d8d',

  },


  suggestionText: {
    color: '#eaeaea',
    marginLeft: 10,
    fontSize: 14,
  },


  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },


  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#003ba7',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 7,
    marginBottom: 7,
    marginTop: 7

  },


  skillChipText: {
    color: '#eaeaea',
    marginRight: 6,
    fontSize: 13,

  },




  genderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#eaeaea',
    borderRadius: 8,
    marginRight: 10,
  },

  selectedGenderButton: {
    backgroundColor: '#eaeaea',
    borderWidth: 1,
    borderColor: '#7c89ff',

  },

  radioCircle: {
    width: 15,
    height: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#777',
    marginRight: 5,
  },

  radioCircleSelected: {
    borderColor: '#7c89ff',
    backgroundColor: '#010f8f',
  },



  genderContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    width: '10%'
  },


  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#444',
    borderRadius: 8,
    marginRight: 10,
  },


  selectedGender: {
    backgroundColor: '#3d3d3d',
    borderWidth: 1,
    borderColor: '#7c89ff',
  },


  disabledGender: {
    opacity: 0.6,
  },


  genderText: {
    color: '#000',
    marginLeft: 7,
  },


  fileName: {
    color: '#aaa',
    width: 180,
    textAlign: 'center',
    marginBottom: 5,
    fontSize: 12,
  },

  resumeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eaeaea',
    borderRadius: 8,
    padding: 10,
    marginBottom: 20,
  },


  resumeName: {
    color: '#222',
    marginLeft: 8,
    flex: 1,
  },

  actionContainer: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 10,
    marginBottom: 30,
  }

});
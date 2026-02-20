import React from 'react'
import Title from '../components/Title'
import { assets } from '../assets/frontend_assets/assets'
import NewsletterBox from '../components/NewsletterBox'
const About = () => {
  return (
    <div>
      <div className='text-2xl text-center pt-8 border-t'>
        <Title text1={'ABOUT'} text2={'US'}/>
      </div>
        <div className='my-10 flex flex-col md:flex-row gap-16'>
          <img   src={assets.about_img} alt="" className='w-full md:max-w-[450px]'/>
          <div className='flex flex-col justify-center gap-6 md:w-2/4 text-gray-600'>
            <p>Lorem ipsum dolor sit, amet consectetur adipisicing elit. Possimus cum, doloribus aspernatur odio ipsum corrupti! A perferendis nisi neque suscipit recusandae eos labore, quibusdam laborum quam quis. Exercitationem, fuga aspernatur cumque ipsam ipsa est nisi, fugit aperiam molestias quam eveniet doloribus eos autem. Cupiditate veniam iure aperiam sunt ratione recusandae?</p>
            <p>Lorem ipsum, dolor sit amet consectetur adipisicing elit. Quidem quam cum ea doloribus illum nihil debitis placeat sed facilis, dicta animi facere totam exercitationem harum corporis voluptatem culpa quasi. Exercitationem quidem explicabo consectetur obcaecati vero quibusdam, tempora alias illo recusandae repellendus laborum officia! Aut, quaerat odit. Magni voluptatum aut accusantium.</p>
            <b className='text-gray-800'>Our Mission</b>
            <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Aperiam ut, minus cupiditate earum veritatis rem ipsa quibusdam vel repellat laboriosam error, ad saepe odio modi ab eius enim asperiores quam porro eum possimus. Eligendi perferendis laboriosam quae sequi, animi vel, neque similique corrupti eius vero assumenda at blanditiis soluta harum!</p>
        </div>
      </div>
      <div className='text-xl py-4'>
        <Title text1={"WHY"} text2={'CHOOSE US'}/>
      </div>
      <div className='flex flex-col md:flex-row text-sm mb-20'>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Quality Assurance:</b>
          <p className='text-gray-600'>Lorem ipsum dolor sit amet consectetur adipisicing elit. Tempore commodi vel repudiandae quod quae adipisci sit ex tenetur ratione illum!</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Convenience:</b>
          <p className='text-gray-600'>Lorem ipsum dolor sit amet consectetur adipisicing elit. Tempore commodi vel repudiandae quod quae adipisci sit ex tenetur ratione illum!</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Exceptional Customer Service</b>
          <p className='text-gray-600'>Lorem ipsum dolor sit amet consectetur adipisicing elit. Tempore commodi vel repudiandae quod quae adipisci sit ex tenetur ratione illum!</p>
        </div>

      </div>
      <NewsletterBox/>
    </div>
  )
}

export default About